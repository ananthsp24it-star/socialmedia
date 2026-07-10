from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import (
    User, Post, Comment, Like, Follow,
    Story, Reel, ReelLike, Notification,
    Conversation, Message, MarketplaceItem, Event, SavedPost
)


# ─── Auth Serializers ───────────────────────────────────────────────────────

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    confirm_password = serializers.CharField(write_only=True)
    name = serializers.CharField(required=True)
    handle = serializers.CharField(required=True)
    email = serializers.EmailField(required=True)
    mobile = serializers.CharField(required=False, allow_blank=True)
    dob = serializers.DateField(required=False, allow_null=True, source='date_of_birth')
    gender = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['id', 'name', 'handle', 'email', 'mobile', 'password', 'confirm_password', 'dob', 'gender']

    def validate_handle(self, value):
        if User.objects.filter(handle=value).exists():
            raise serializers.ValidationError("Username is already taken.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email is already registered.")
        return value

    def validate(self, data):
        if data.get('password') != data.get('confirm_password'):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return data

    def create(self, validated_data):
        validated_data.pop('confirm_password', None)
        name = validated_data.pop('name', '')
        handle = validated_data.pop('handle', '')
        mobile = validated_data.pop('mobile', '')
        dob = validated_data.pop('date_of_birth', None)
        gender = validated_data.pop('gender', '')
        password = validated_data.pop('password')
        email = validated_data.get('email', '')

        user = User.objects.create_user(
            username=handle,
            email=email,
            password=password,
            name=name,
            handle=handle,
            mobile=mobile,
            date_of_birth=dob,
            gender=gender,
            avatar=f'https://i.pravatar.cc/150?u={handle}',
        )
        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(username=data['username'], password=data['password'])
        if not user:
            # Try login by email
            try:
                u = User.objects.get(email=data['username'])
                user = authenticate(username=u.username, password=data['password'])
            except User.DoesNotExist:
                pass
        if not user:
            raise serializers.ValidationError("Invalid credentials. Please try again.")
        data['user'] = user
        return data


# ─── User Serializers ───────────────────────────────────────────────────────

class UserMinimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'handle', 'name', 'avatar', 'verified']


class UserSerializer(serializers.ModelSerializer):
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'handle', 'name', 'bio', 'avatar',
            'location', 'website', 'occupation', 'education',
            'verified', 'gender', 'mobile', 'email', 'created_at',
            'followers_count', 'following_count', 'posts_count'
        ]
        read_only_fields = ['id', 'created_at', 'followers_count', 'following_count', 'posts_count']

    def get_followers_count(self, obj):
        return obj.followers.count()

    def get_following_count(self, obj):
        return obj.following.count()

    def get_posts_count(self, obj):
        return obj.posts.count()


# ─── Post Serializers ───────────────────────────────────────────────────────

class CommentSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='user.name', read_only=True)
    author_handle = serializers.CharField(source='user.handle', read_only=True)
    author_avatar = serializers.CharField(source='user.avatar', read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'post', 'user', 'content', 'timestamp', 'author_name', 'author_handle', 'author_avatar']
        read_only_fields = ['user', 'timestamp']


class PostSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    handle = serializers.CharField(source='user.handle', read_only=True)
    name = serializers.CharField(source='user.name', read_only=True)
    avatar = serializers.CharField(source='user.avatar', read_only=True)
    verified = serializers.BooleanField(source='user.verified', read_only=True)

    likes_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id', 'user_id', 'handle', 'name', 'avatar', 'verified',
            'content', 'image', 'timestamp',
            'likes_count', 'comments_count', 'is_liked', 'is_saved'
        ]

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_comments_count(self, obj):
        return obj.comments.count()

    def _get_user_id(self):
        request = self.context.get('request')
        if request and hasattr(request, 'user') and request.user.is_authenticated:
            return request.user.id
        if request and request.GET.get('userId'):
            return request.GET.get('userId')
        return None

    def get_is_liked(self, obj):
        uid = self._get_user_id()
        if uid:
            return obj.likes.filter(user_id=uid).exists()
        return False

    def get_is_saved(self, obj):
        uid = self._get_user_id()
        if uid:
            return obj.saved_by.filter(user_id=uid).exists()
        return False


# ─── Story Serializer ───────────────────────────────────────────────────────

class StorySerializer(serializers.ModelSerializer):
    user_handle = serializers.CharField(source='user.handle', read_only=True)
    user_name = serializers.CharField(source='user.name', read_only=True)
    user_avatar = serializers.CharField(source='user.avatar', read_only=True)
    viewed = serializers.SerializerMethodField()

    class Meta:
        model = Story
        fields = ['id', 'user', 'user_handle', 'user_name', 'user_avatar', 'image', 'caption', 'timestamp', 'viewed']
        read_only_fields = ['user', 'timestamp']

    def get_viewed(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.viewed_by.filter(id=request.user.id).exists()
        return False


# ─── Reel Serializer ────────────────────────────────────────────────────────

class ReelSerializer(serializers.ModelSerializer):
    user_handle = serializers.CharField(source='user.handle', read_only=True)
    user_name = serializers.CharField(source='user.name', read_only=True)
    user_avatar = serializers.CharField(source='user.avatar', read_only=True)
    likes_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()

    class Meta:
        model = Reel
        fields = [
            'id', 'user', 'user_handle', 'user_name', 'user_avatar',
            'thumbnail', 'video_url', 'caption', 'music', 'views',
            'timestamp', 'likes_count', 'comments_count', 'is_liked'
        ]
        read_only_fields = ['user', 'views', 'timestamp']

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_comments_count(self, obj):
        return obj.comments_count if hasattr(obj, 'comments_count') else 0

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False


# ─── Notification Serializer ────────────────────────────────────────────────

class NotificationSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.name', read_only=True, allow_null=True)
    sender_handle = serializers.CharField(source='sender.handle', read_only=True, allow_null=True)
    sender_avatar = serializers.CharField(source='sender.avatar', read_only=True, allow_null=True)

    class Meta:
        model = Notification
        fields = [
            'id', 'type', 'text', 'read', 'timestamp',
            'sender_name', 'sender_handle', 'sender_avatar', 'post'
        ]


# ─── Conversation & Message Serializers ────────────────────────────────────

class MessageSerializer(serializers.ModelSerializer):
    sender_handle = serializers.CharField(source='sender.handle', read_only=True)
    sender_avatar = serializers.CharField(source='sender.avatar', read_only=True)
    sender_name = serializers.CharField(source='sender.name', read_only=True)

    class Meta:
        model = Message
        fields = ['id', 'conversation', 'sender', 'sender_handle', 'sender_name', 'sender_avatar', 'text', 'timestamp', 'read']
        read_only_fields = ['sender', 'timestamp']


class ConversationSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = ['id', 'other_user', 'last_message', 'unread_count', 'updated_at']

    def get_other_user(self, obj):
        request = self.context.get('request')
        if request:
            other = obj.participants.exclude(id=request.user.id).first()
            if other:
                return UserMinimalSerializer(other).data
        return None

    def get_last_message(self, obj):
        msg = obj.messages.last()
        if msg:
            return {'text': msg.text, 'timestamp': msg.timestamp, 'sender_id': msg.sender_id}
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request:
            return obj.messages.filter(read=False).exclude(sender=request.user).count()
        return 0


# ─── Marketplace Serializer ─────────────────────────────────────────────────

class MarketplaceItemSerializer(serializers.ModelSerializer):
    seller_name = serializers.CharField(source='seller.name', read_only=True)
    seller_handle = serializers.CharField(source='seller.handle', read_only=True)
    seller_avatar = serializers.CharField(source='seller.avatar', read_only=True)

    class Meta:
        model = MarketplaceItem
        fields = [
            'id', 'title', 'description', 'price', 'image', 'category', 'condition',
            'seller', 'seller_name', 'seller_handle', 'seller_avatar', 'timestamp', 'active'
        ]
        read_only_fields = ['seller', 'timestamp']


# ─── Event Serializer ───────────────────────────────────────────────────────

class EventSerializer(serializers.ModelSerializer):
    organizer_name = serializers.CharField(source='organizer.name', read_only=True)
    organizer_handle = serializers.CharField(source='organizer.handle', read_only=True)
    attendees_count = serializers.SerializerMethodField()
    is_attending = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            'id', 'title', 'description', 'date', 'time', 'location', 'image', 'category',
            'organizer', 'organizer_name', 'organizer_handle',
            'attendees_count', 'is_attending', 'timestamp'
        ]
        read_only_fields = ['organizer', 'timestamp']

    def get_attendees_count(self, obj):
        return obj.attendees.count()

    def get_is_attending(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.attendees.filter(id=request.user.id).exists()
        return False


# ─── Saved Post Serializer ──────────────────────────────────────────────────

class SavedPostSerializer(serializers.ModelSerializer):
    post_data = PostSerializer(source='post', read_only=True)

    class Meta:
        model = SavedPost
        fields = ['id', 'post', 'post_data', 'collection_name', 'timestamp']
        read_only_fields = ['timestamp']
