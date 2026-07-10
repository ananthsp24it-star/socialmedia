"""
Nexus API Views — Django REST + MongoDB Atlas (raw pymongo)
Architecture:
  - Django ORM  → SQLite  → auth.User (login/sessions/tokens)
  - pymongo     → Atlas   → all social data (posts, messages, etc.)
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.contrib.auth.hashers import make_password
from django.conf import settings

from bson import ObjectId
from bson.errors import InvalidId
from datetime import datetime, timedelta, timezone

from .mongodb import db

# ─── Collections ──────────────────────────────────────────────────────────
users_col       = db['users']
posts_col       = db['posts']
comments_col    = db['comments']
likes_col       = db['likes']
follows_col     = db['follows']
stories_col     = db['stories']
reels_col       = db['reels']
reel_likes_col  = db['reel_likes']
notifs_col      = db['notifications']
convs_col       = db['conversations']
msgs_col        = db['messages']
market_col      = db['marketplace']
events_col      = db['events']
saved_col       = db['saved_posts']


# ─── Helper Utilities ──────────────────────────────────────────────────────

def oid(id_str):
    """Convert string to ObjectId safely."""
    try:
        return ObjectId(id_str)
    except (InvalidId, TypeError):
        return None


def serialize(doc):
    """Convert MongoDB document to JSON-safe dict."""
    if doc is None:
        return None
    doc = dict(doc)
    if '_id' in doc:
        doc['id'] = str(doc.pop('_id'))
    # Recursively convert nested ObjectIds
    for k, v in doc.items():
        if isinstance(v, ObjectId):
            doc[k] = str(v)
        elif isinstance(v, list):
            doc[k] = [str(i) if isinstance(i, ObjectId) else i for i in v]
    return doc


def serialize_many(docs):
    return [serialize(d) for d in docs]


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def get_tokens_for_user(user_id, handle):
    """Generate JWT tokens using simplejwt for a MongoDB user (by handle)."""
    from rest_framework_simplejwt.tokens import RefreshToken as RT
    # We issue tokens carrying the mongo user_id as the identifier
    from rest_framework_simplejwt.tokens import AccessToken
    refresh = RT()
    refresh['user_id'] = str(user_id)
    refresh['handle'] = handle
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


def get_current_user(request):
    """Extract current user from JWT and look up in MongoDB users collection."""
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return None
    token_str = auth_header.split(' ', 1)[1]
    try:
        from rest_framework_simplejwt.tokens import AccessToken
        token = AccessToken(token_str)
        user_id = token.get('user_id')
        if user_id:
            return users_col.find_one({'_id': oid(user_id)})
    except Exception:
        pass
    return None


def create_notification(recipient_id, sender_id, notif_type, text, post_id=None):
    if str(recipient_id) == str(sender_id):
        return
    notifs_col.insert_one({
        'recipient_id': str(recipient_id),
        'sender_id': str(sender_id),
        'type': notif_type,
        'text': text,
        'post_id': str(post_id) if post_id else None,
        'read': False,
        'timestamp': now_iso()
    })


def enrich_post(post, current_user_id=None):
    """Add user info, likes count, comment count, is_liked, is_saved to a post."""
    post = serialize(post)
    user = users_col.find_one({'_id': oid(post.get('user_id'))})
    if user:
        post['handle'] = user.get('handle', '')
        post['name'] = user.get('name', '')
        post['avatar'] = user.get('avatar', '')
        post['verified'] = user.get('verified', False)
    post['likes_count'] = likes_col.count_documents({'post_id': post['id']})
    post['comments_count'] = comments_col.count_documents({'post_id': post['id']})
    post['is_liked'] = False
    post['is_saved'] = False
    if current_user_id:
        post['is_liked'] = likes_col.count_documents({'post_id': post['id'], 'user_id': str(current_user_id)}) > 0
        post['is_saved'] = saved_col.count_documents({'post_id': post['id'], 'user_id': str(current_user_id)}) > 0
    return post


def user_public(user):
    """Return safe public user dict."""
    u = serialize(user)
    u.pop('password', None)
    u['followers_count'] = follows_col.count_documents({'following_id': u['id']})
    u['following_count'] = follows_col.count_documents({'follower_id': u['id']})
    u['posts_count'] = posts_col.count_documents({'user_id': u['id']})
    return u


# ═══════════════════════════════════════════════════════
# AUTH
# ═══════════════════════════════════════════════════════

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    data = request.data
    handle = data.get('handle', '').strip()
    email  = data.get('email', '').strip()
    password = data.get('password', '')
    confirm  = data.get('confirm_password', '')
    name     = data.get('name', '').strip()

    if not handle or not email or not password or not name:
        return Response({'error': 'All fields are required.'}, status=400)
    if password != confirm:
        return Response({'confirm_password': ['Passwords do not match.']}, status=400)
    if users_col.find_one({'handle': handle}):
        return Response({'handle': ['Username already taken.']}, status=400)
    if users_col.find_one({'email': email}):
        return Response({'email': ['Email already registered.']}, status=400)

    doc = {
        'handle':      handle,
        'name':        name,
        'email':       email,
        'password':    make_password(password),
        'mobile':      data.get('mobile', ''),
        'bio':         '',
        'avatar':      f'https://i.pravatar.cc/150?u={handle}',
        'location':    '',
        'website':     '',
        'occupation':  '',
        'education':   '',
        'verified':    False,
        'gender':      data.get('gender', ''),
        'date_of_birth': data.get('dob', ''),
        'created_at':  now_iso(),
    }
    result = users_col.insert_one(doc)
    user_id = result.inserted_id
    tokens = get_tokens_for_user(user_id, handle)
    user = users_col.find_one({'_id': user_id})
    return Response({'user': user_public(user), 'tokens': tokens, 'message': 'Welcome to Nexus!'}, status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    username = request.data.get('username', '').strip()
    password = request.data.get('password', '')

    # Find by handle or email
    user = users_col.find_one({'$or': [{'handle': username}, {'email': username}]})
    if not user:
        return Response({'non_field_errors': ['No account found with these credentials.']}, status=401)

    from django.contrib.auth.hashers import check_password
    if not check_password(password, user.get('password', '')):
        return Response({'non_field_errors': ['Incorrect password.']}, status=401)

    tokens = get_tokens_for_user(user['_id'], user['handle'])
    return Response({'user': user_public(user), 'tokens': tokens, 'message': 'Login successful!'})


@api_view(['POST'])
@permission_classes([AllowAny])
def logout(request):
    return Response({'message': 'Logged out successfully.'})


@api_view(['GET'])
@permission_classes([AllowAny])
def check_username(request, handle):
    exists = users_col.count_documents({'handle': handle}) > 0
    return Response({'available': not exists, 'handle': handle})


# ═══════════════════════════════════════════════════════
# CURRENT USER
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def current_user(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Not authenticated.'}, status=401)
    return Response(user_public(user))


@api_view(['PATCH'])
@permission_classes([AllowAny])
def update_profile(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Not authenticated.'}, status=401)

    allowed = ['name', 'bio', 'avatar', 'location', 'website', 'occupation', 'education', 'gender', 'mobile']
    updates = {k: request.data[k] for k in allowed if k in request.data}

    new_pw  = request.data.get('new_password')
    old_pw  = request.data.get('old_password')
    if new_pw and old_pw:
        from django.contrib.auth.hashers import check_password
        if not check_password(old_pw, user.get('password', '')):
            return Response({'error': 'Current password is incorrect.'}, status=400)
        updates['password'] = make_password(new_pw)

    users_col.update_one({'_id': user['_id']}, {'$set': updates})
    updated = users_col.find_one({'_id': user['_id']})
    return Response(user_public(updated))


# ═══════════════════════════════════════════════════════
# FEED & POSTS
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def feed(request):
    user = get_current_user(request)
    uid = str(user['_id']) if user else None

    if uid:
        following = [f['following_id'] for f in follows_col.find({'follower_id': uid})]
        following.append(uid)
        posts = list(posts_col.find({'user_id': {'$in': following}}).sort('timestamp', -1).limit(50))
        if not posts:
            posts = list(posts_col.find().sort('timestamp', -1).limit(50))
    else:
        posts = list(posts_col.find().sort('timestamp', -1).limit(50))

    return Response([enrich_post(p, uid) for p in posts])


@api_view(['POST'])
@permission_classes([AllowAny])
def create_post(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)

    content = request.data.get('content', '').strip()
    image   = request.data.get('image', '')
    if not content and not image:
        return Response({'error': 'Content or image required.'}, status=400)

    post = {
        'user_id':   str(user['_id']),
        'content':   content,
        'image':     image,
        'timestamp': now_iso(),
    }
    result = posts_col.insert_one(post)
    post['_id'] = result.inserted_id
    return Response(enrich_post(post, str(user['_id'])), status=201)


@api_view(['DELETE'])
@permission_classes([AllowAny])
def delete_post(request, pk):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    post = posts_col.find_one({'_id': oid(pk)})
    if not post:
        return Response({'error': 'Post not found.'}, status=404)
    if post['user_id'] != str(user['_id']):
        return Response({'error': 'Not authorized.'}, status=403)
    posts_col.delete_one({'_id': oid(pk)})
    return Response({'message': 'Post deleted.'})


@api_view(['POST'])
@permission_classes([AllowAny])
def toggle_like(request, pk):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    existing = likes_col.find_one({'post_id': pk, 'user_id': uid})
    if existing:
        likes_col.delete_one({'_id': existing['_id']})
        action = 'unliked'
    else:
        likes_col.insert_one({'post_id': pk, 'user_id': uid, 'timestamp': now_iso()})
        action = 'liked'
        post = posts_col.find_one({'_id': oid(pk)})
        if post:
            create_notification(post['user_id'], uid, 'like', 'liked your post', pk)
    return Response({'action': action, 'likes_count': likes_col.count_documents({'post_id': pk})})


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def post_comments(request, pk):
    if request.method == 'GET':
        comments = list(comments_col.find({'post_id': pk}).sort('timestamp', 1))
        result = []
        for c in comments:
            c = serialize(c)
            author = users_col.find_one({'_id': oid(c.get('user_id'))})
            if author:
                c['author_name']   = author.get('name', '')
                c['author_handle'] = author.get('handle', '')
                c['author_avatar'] = author.get('avatar', '')
            result.append(c)
        return Response(result)

    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    content = request.data.get('content', '').strip()
    if not content:
        return Response({'error': 'Comment content required.'}, status=400)
    comment = {
        'post_id':   pk,
        'user_id':   str(user['_id']),
        'content':   content,
        'timestamp': now_iso(),
    }
    result = comments_col.insert_one(comment)
    comment['_id'] = result.inserted_id
    c = serialize(comment)
    c['author_name']   = user.get('name', '')
    c['author_handle'] = user.get('handle', '')
    c['author_avatar'] = user.get('avatar', '')
    post = posts_col.find_one({'_id': oid(pk)})
    if post:
        create_notification(post['user_id'], str(user['_id']), 'comment', f'commented: "{content[:60]}"', pk)
    return Response(c, status=201)


# ═══════════════════════════════════════════════════════
# USERS & PROFILES
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def user_profile(request, handle):
    user = users_col.find_one({'handle': handle})
    if not user:
        return Response({'error': 'User not found.'}, status=404)
    data = user_public(user)
    current = get_current_user(request)
    data['is_following'] = False
    if current:
        data['is_following'] = follows_col.count_documents({
            'follower_id': str(current['_id']), 'following_id': str(user['_id'])
        }) > 0
    uid = str(user['_id'])
    posts = list(posts_col.find({'user_id': uid}).sort('timestamp', -1))
    data['posts'] = [enrich_post(p, str(current['_id']) if current else None) for p in posts]
    return Response(data)


@api_view(['POST'])
@permission_classes([AllowAny])
def toggle_follow(request, handle):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    target = users_col.find_one({'handle': handle})
    if not target:
        return Response({'error': 'User not found.'}, status=404)
    if str(user['_id']) == str(target['_id']):
        return Response({'error': 'Cannot follow yourself.'}, status=400)
    uid = str(user['_id'])
    tid = str(target['_id'])
    existing = follows_col.find_one({'follower_id': uid, 'following_id': tid})
    if existing:
        follows_col.delete_one({'_id': existing['_id']})
        action = 'unfollowed'
    else:
        follows_col.insert_one({'follower_id': uid, 'following_id': tid, 'timestamp': now_iso()})
        action = 'followed'
        create_notification(tid, uid, 'follow', 'started following you')
    return Response({'action': action, 'followers_count': follows_col.count_documents({'following_id': tid})})


@api_view(['GET'])
@permission_classes([AllowAny])
def search_users(request):
    q = request.GET.get('q', '').strip()
    if not q:
        return Response([])
    users = list(users_col.find({
        '$or': [{'handle': {'$regex': q, '$options': 'i'}}, {'name': {'$regex': q, '$options': 'i'}}]
    }).limit(20))
    return Response([user_public(u) for u in users])


@api_view(['GET'])
@permission_classes([AllowAny])
def search_posts(request):
    q = request.GET.get('q', '').strip()
    if not q:
        return Response([])
    user = get_current_user(request)
    uid = str(user['_id']) if user else None
    posts = list(posts_col.find({'content': {'$regex': q, '$options': 'i'}}).limit(30))
    return Response([enrich_post(p, uid) for p in posts])


@api_view(['GET'])
@permission_classes([AllowAny])
def explore_posts(request):
    user = get_current_user(request)
    uid = str(user['_id']) if user else None
    posts = list(posts_col.find({'image': {'$ne': ''}}).sort('timestamp', -1).limit(50))
    return Response([enrich_post(p, uid) for p in posts])


# ═══════════════════════════════════════════════════════
# STORIES
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def stories(request):
    cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    story_list = list(stories_col.find({'timestamp': {'$gte': cutoff}}).sort('timestamp', -1))
    current = get_current_user(request)
    result = []
    for s in story_list:
        s = serialize(s)
        author = users_col.find_one({'_id': oid(s.get('user_id'))})
        if author:
            s['user_handle'] = author.get('handle', '')
            s['user_name']   = author.get('name', '')
            s['user_avatar'] = author.get('avatar', '')
        s['viewed'] = current and str(current['_id']) in s.get('viewed_by', [])
        result.append(s)
    return Response(result)


@api_view(['POST'])
@permission_classes([AllowAny])
def create_story(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    image = request.data.get('image', '').strip()
    if not image:
        return Response({'error': 'Image URL required.'}, status=400)
    story = {
        'user_id': str(user['_id']),
        'image': image,
        'caption': request.data.get('caption', ''),
        'timestamp': now_iso(),
        'viewed_by': []
    }
    result = stories_col.insert_one(story)
    story['_id'] = result.inserted_id
    return Response(serialize(story), status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
def view_story(request, pk):
    user = get_current_user(request)
    if not user:
        return Response({'message': 'ok'})
    stories_col.update_one({'_id': oid(pk)}, {'$addToSet': {'viewed_by': str(user['_id'])}})
    return Response({'message': 'Marked as viewed.'})


# ═══════════════════════════════════════════════════════
# REELS
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def reels(request):
    current = get_current_user(request)
    uid = str(current['_id']) if current else None
    reel_list = list(reels_col.find().sort('timestamp', -1))
    result = []
    for r in reel_list:
        r = serialize(r)
        author = users_col.find_one({'_id': oid(r.get('user_id'))})
        if author:
            r['user_handle'] = author.get('handle', '')
            r['user_name']   = author.get('name', '')
            r['user_avatar'] = author.get('avatar', '')
        r['likes_count']   = reel_likes_col.count_documents({'reel_id': r['id']})
        r['comments_count'] = comments_col.count_documents({'post_id': r['id']})
        r['is_liked'] = uid and reel_likes_col.count_documents({'reel_id': r['id'], 'user_id': uid}) > 0
        result.append(r)
    return Response(result)


@api_view(['POST'])
@permission_classes([AllowAny])
def create_reel(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    reel = {
        'user_id':   str(user['_id']),
        'thumbnail': request.data.get('thumbnail', ''),
        'video_url': request.data.get('video_url', ''),
        'caption':   request.data.get('caption', ''),
        'music':     request.data.get('music', ''),
        'views':     0,
        'timestamp': now_iso(),
    }
    result = reels_col.insert_one(reel)
    reel['_id'] = result.inserted_id
    return Response(serialize(reel), status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
def toggle_reel_like(request, pk):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    existing = reel_likes_col.find_one({'reel_id': pk, 'user_id': uid})
    if existing:
        reel_likes_col.delete_one({'_id': existing['_id']})
        action = 'unliked'
    else:
        reel_likes_col.insert_one({'reel_id': pk, 'user_id': uid, 'timestamp': now_iso()})
        action = 'liked'
    return Response({'action': action, 'likes_count': reel_likes_col.count_documents({'reel_id': pk})})


# ═══════════════════════════════════════════════════════
# NOTIFICATIONS
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def notifications(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    notifs = list(notifs_col.find({'recipient_id': uid}).sort('timestamp', -1).limit(50))
    result = []
    for n in notifs:
        n = serialize(n)
        sender = users_col.find_one({'_id': oid(n.get('sender_id'))})
        if sender:
            n['sender_name']   = sender.get('name', '')
            n['sender_handle'] = sender.get('handle', '')
            n['sender_avatar'] = sender.get('avatar', '')
        result.append(n)
    return Response(result)


@api_view(['GET'])
@permission_classes([AllowAny])
def notifications_count(request):
    user = get_current_user(request)
    if not user:
        return Response({'unread_count': 0})
    count = notifs_col.count_documents({'recipient_id': str(user['_id']), 'read': False})
    return Response({'unread_count': count})


@api_view(['POST'])
@permission_classes([AllowAny])
def mark_notifications_read(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    notif_id = request.data.get('id')
    query = {'recipient_id': str(user['_id'])}
    if notif_id:
        query['_id'] = oid(notif_id)
    notifs_col.update_many(query, {'$set': {'read': True}})
    return Response({'message': 'Marked as read.'})


# ═══════════════════════════════════════════════════════
# MESSAGES & CONVERSATIONS
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def conversations(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    conv_list = list(convs_col.find({'participants': uid}).sort('updated_at', -1))
    result = []
    for c in conv_list:
        c = serialize(c)
        other_id = next((p for p in c.get('participants', []) if p != uid), None)
        other_user = users_col.find_one({'_id': oid(other_id)}) if other_id else None
        c['other_user'] = user_public(other_user) if other_user else None
        last_msg = msgs_col.find_one({'conversation_id': c['id']}, sort=[('timestamp', -1)])
        c['last_message'] = serialize(last_msg) if last_msg else None
        c['unread_count'] = msgs_col.count_documents({
            'conversation_id': c['id'], 'read': False, 'sender_id': {'$ne': uid}
        })
        result.append(c)
    return Response(result)


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def conversation_messages(request, conv_id):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])

    conv = convs_col.find_one({'_id': oid(conv_id), 'participants': uid})
    if not conv:
        return Response({'error': 'Conversation not found.'}, status=404)

    if request.method == 'GET':
        msgs_col.update_many({'conversation_id': conv_id, 'sender_id': {'$ne': uid}}, {'$set': {'read': True}})
        msgs = list(msgs_col.find({'conversation_id': conv_id}).sort('timestamp', 1))
        result = []
        for m in msgs:
            m = serialize(m)
            sender = users_col.find_one({'_id': oid(m.get('sender_id'))})
            if sender:
                m['sender_handle'] = sender.get('handle', '')
                m['sender_name']   = sender.get('name', '')
                m['sender_avatar'] = sender.get('avatar', '')
            result.append(m)
        return Response(result)

    text = request.data.get('text', '').strip()
    if not text:
        return Response({'error': 'Message text required.'}, status=400)
    msg = {
        'conversation_id': conv_id,
        'sender_id': uid,
        'text': text,
        'timestamp': now_iso(),
        'read': False
    }
    result = msgs_col.insert_one(msg)
    convs_col.update_one({'_id': oid(conv_id)}, {'$set': {'updated_at': now_iso()}})
    msg['_id'] = result.inserted_id
    other_id = next((p for p in conv.get('participants', []) if p != uid), None)
    if other_id:
        create_notification(other_id, uid, 'system', f'sent you a message: "{text[:50]}"')
    return Response(serialize(msg), status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
def start_conversation(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    target_id = request.data.get('target_user_id')
    text = request.data.get('text', '').strip()

    if not target_id:
        return Response({'error': 'target_user_id is required.'}, status=400)
    if target_id == uid:
        return Response({'error': 'Cannot message yourself.'}, status=400)

    # Find existing 1-1 conversation
    existing = convs_col.find_one({'participants': {'$all': [uid, target_id], '$size': 2}})
    if existing:
        conv_id = str(existing['_id'])
    else:
        conv = {'participants': [uid, target_id], 'created_at': now_iso(), 'updated_at': now_iso()}
        res = convs_col.insert_one(conv)
        conv_id = str(res.inserted_id)

    if text:
        msgs_col.insert_one({'conversation_id': conv_id, 'sender_id': uid, 'text': text, 'timestamp': now_iso(), 'read': False})
        convs_col.update_one({'_id': oid(conv_id)}, {'$set': {'updated_at': now_iso()}})

    conv = convs_col.find_one({'_id': oid(conv_id)})
    c = serialize(conv)
    other = users_col.find_one({'_id': oid(target_id)})
    c['other_user'] = user_public(other) if other else None
    return Response(c, status=201)


# ═══════════════════════════════════════════════════════
# MARKETPLACE
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def marketplace(request):
    query = {'active': True}
    category = request.GET.get('category')
    if category:
        query['category'] = {'$regex': category, '$options': 'i'}
    items = list(market_col.find(query).sort('timestamp', -1))
    result = []
    for item in items:
        item = serialize(item)
        seller = users_col.find_one({'_id': oid(item.get('seller_id'))})
        if seller:
            item['seller_name']   = seller.get('name', '')
            item['seller_handle'] = seller.get('handle', '')
            item['seller_avatar'] = seller.get('avatar', '')
        result.append(item)
    return Response(result)


@api_view(['POST'])
@permission_classes([AllowAny])
def create_marketplace_item(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    data = request.data
    item = {
        'seller_id':   str(user['_id']),
        'title':       data.get('title', ''),
        'description': data.get('description', ''),
        'price':       data.get('price', ''),
        'image':       data.get('image', ''),
        'category':    data.get('category', ''),
        'condition':   data.get('condition', 'new'),
        'active':      True,
        'timestamp':   now_iso(),
    }
    result = market_col.insert_one(item)
    item['_id'] = result.inserted_id
    return Response(serialize(item), status=201)


@api_view(['GET', 'DELETE'])
@permission_classes([AllowAny])
def marketplace_item(request, pk):
    item = market_col.find_one({'_id': oid(pk)})
    if not item:
        return Response({'error': 'Item not found.'}, status=404)
    if request.method == 'DELETE':
        user = get_current_user(request)
        if not user or item['seller_id'] != str(user['_id']):
            return Response({'error': 'Not authorized.'}, status=403)
        market_col.delete_one({'_id': oid(pk)})
        return Response({'message': 'Item removed.'})
    item = serialize(item)
    seller = users_col.find_one({'_id': oid(item.get('seller_id'))})
    if seller:
        item['seller_name']   = seller.get('name', '')
        item['seller_handle'] = seller.get('handle', '')
        item['seller'] = str(seller['_id'])
    return Response(item)


# ═══════════════════════════════════════════════════════
# EVENTS
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def events(request):
    current = get_current_user(request)
    uid = str(current['_id']) if current else None
    event_list = list(events_col.find().sort('timestamp', -1))
    result = []
    for e in event_list:
        e = serialize(e)
        org = users_col.find_one({'_id': oid(e.get('organizer_id'))})
        if org:
            e['organizer_name']   = org.get('name', '')
            e['organizer_handle'] = org.get('handle', '')
        e['attendees_count'] = len(e.get('attendees', []))
        e['is_attending'] = uid and uid in e.get('attendees', [])
        result.append(e)
    return Response(result)


@api_view(['POST'])
@permission_classes([AllowAny])
def create_event(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    data = request.data
    event = {
        'organizer_id': str(user['_id']),
        'title':        data.get('title', ''),
        'description':  data.get('description', ''),
        'date':         data.get('date', ''),
        'time':         data.get('time', ''),
        'location':     data.get('location', ''),
        'image':        data.get('image', ''),
        'category':     data.get('category', ''),
        'attendees':    [],
        'timestamp':    now_iso(),
    }
    result = events_col.insert_one(event)
    event['_id'] = result.inserted_id
    return Response(serialize(event), status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
def toggle_event_attend(request, pk):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    event = events_col.find_one({'_id': oid(pk)})
    if not event:
        return Response({'error': 'Event not found.'}, status=404)
    attendees = event.get('attendees', [])
    if uid in attendees:
        events_col.update_one({'_id': oid(pk)}, {'$pull': {'attendees': uid}})
        action = 'left'
    else:
        events_col.update_one({'_id': oid(pk)}, {'$addToSet': {'attendees': uid}})
        action = 'joined'
    updated = events_col.find_one({'_id': oid(pk)})
    return Response({'action': action, 'attendees_count': len(updated.get('attendees', []))})


# ═══════════════════════════════════════════════════════
# SAVED POSTS
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def saved_posts(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    query = {'user_id': uid}
    collection = request.GET.get('collection')
    if collection:
        query['collection_name'] = collection
    saved = list(saved_col.find(query).sort('timestamp', -1))
    result = []
    for s in saved:
        s = serialize(s)
        post = posts_col.find_one({'_id': oid(s.get('post_id'))})
        if post:
            s['post_data'] = enrich_post(post, uid)
        result.append(s)
    return Response(result)


@api_view(['GET'])
@permission_classes([AllowAny])
def saved_collections(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    pipeline = [
        {'$match': {'user_id': uid}},
        {'$group': {'_id': '$collection_name', 'count': {'$sum': 1}, 'first_post_id': {'$first': '$post_id'}}},
        {'$sort': {'_id': 1}}
    ]
    collections = list(saved_col.aggregate(pipeline))
    result = []
    for c in collections:
        post = posts_col.find_one({'_id': oid(c['first_post_id'])})
        result.append({
            'name': c['_id'],
            'count': c['count'],
            'cover': post.get('image', '') if post else ''
        })
    return Response(result)


@api_view(['POST'])
@permission_classes([AllowAny])
def save_post(request):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    uid = str(user['_id'])
    post_id = request.data.get('post_id')
    collection_name = request.data.get('collection_name', 'General')
    if saved_col.count_documents({'user_id': uid, 'post_id': post_id}) > 0:
        return Response({'error': 'Post already saved.'}, status=400)
    saved = {'user_id': uid, 'post_id': post_id, 'collection_name': collection_name, 'timestamp': now_iso()}
    result = saved_col.insert_one(saved)
    saved['_id'] = result.inserted_id
    return Response(serialize(saved), status=201)


@api_view(['DELETE'])
@permission_classes([AllowAny])
def unsave_post(request, pk):
    user = get_current_user(request)
    if not user:
        return Response({'error': 'Authentication required.'}, status=401)
    result = saved_col.delete_one({'_id': oid(pk), 'user_id': str(user['_id'])})
    if result.deleted_count == 0:
        return Response({'error': 'Not found.'}, status=404)
    return Response({'message': 'Removed from saved.'})


# ═══════════════════════════════════════════════════════
# ADMIN STATS
# ═══════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def admin_stats(request):
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    return Response({
        'totalUsers':            users_col.count_documents({}),
        'activeUsers':           users_col.count_documents({'last_login': {'$gte': today_start}}),
        'totalPosts':            posts_col.count_documents({}),
        'totalReels':            reels_col.count_documents({}),
        'totalStories':          stories_col.count_documents({}),
        'totalMessages':         msgs_col.count_documents({}),
        'totalLikes':            likes_col.count_documents({}),
        'totalComments':         comments_col.count_documents({}),
        'newUsersToday':         users_col.count_documents({'created_at': {'$gte': today_start}}),
        'totalEvents':           events_col.count_documents({}),
        'totalMarketplaceItems': market_col.count_documents({'active': True}),
        'revenue':               '$0',
    })
