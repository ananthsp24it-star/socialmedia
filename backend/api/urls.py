from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [

    # ─── Auth ──────────────────────────────────────────────
    path('auth/register/', views.register, name='register'),
    path('auth/login/', views.login, name='login'),
    path('auth/logout/', views.logout, name='logout'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/check-username/<str:handle>/', views.check_username, name='check_username'),

    # ─── Current User ──────────────────────────────────────
    path('me/', views.current_user, name='current_user'),
    path('me/update/', views.update_profile, name='update_profile'),

    # ─── Feed & Posts ──────────────────────────────────────
    path('feed/', views.feed, name='feed'),
    path('posts/', views.create_post, name='create_post'),
    path('posts/<int:pk>/delete/', views.delete_post, name='delete_post'),
    path('posts/<int:pk>/like/', views.toggle_like, name='toggle_like'),
    path('posts/<int:pk>/comments/', views.post_comments, name='post_comments'),

    # ─── Explore & Search ──────────────────────────────────
    path('explore/', views.explore_posts, name='explore_posts'),
    path('search/users/', views.search_users, name='search_users'),
    path('search/posts/', views.search_posts, name='search_posts'),

    # ─── Users & Profiles ──────────────────────────────────
    path('users/<str:handle>/', views.user_profile, name='user_profile'),
    path('users/<str:handle>/follow/', views.toggle_follow, name='toggle_follow'),

    # ─── Stories ───────────────────────────────────────────
    path('stories/', views.stories, name='stories'),
    path('stories/create/', views.create_story, name='create_story'),
    path('stories/<int:pk>/view/', views.view_story, name='view_story'),

    # ─── Reels ─────────────────────────────────────────────
    path('reels/', views.reels, name='reels'),
    path('reels/create/', views.create_reel, name='create_reel'),
    path('reels/<int:pk>/like/', views.toggle_reel_like, name='toggle_reel_like'),

    # ─── Notifications ─────────────────────────────────────
    path('notifications/', views.notifications, name='notifications'),
    path('notifications/count/', views.notifications_count, name='notifications_count'),
    path('notifications/read/', views.mark_notifications_read, name='mark_notifications_read'),

    # ─── Messages & Conversations ───────────────────────────
    path('conversations/', views.conversations, name='conversations'),
    path('conversations/start/', views.start_conversation, name='start_conversation'),
    path('conversations/<int:conv_id>/messages/', views.conversation_messages, name='conversation_messages'),

    # ─── Marketplace ───────────────────────────────────────
    path('marketplace/', views.marketplace, name='marketplace'),
    path('marketplace/create/', views.create_marketplace_item, name='create_marketplace_item'),
    path('marketplace/<int:pk>/', views.marketplace_item, name='marketplace_item'),

    # ─── Events ────────────────────────────────────────────
    path('events/', views.events, name='events'),
    path('events/create/', views.create_event, name='create_event'),
    path('events/<int:pk>/attend/', views.toggle_event_attend, name='toggle_event_attend'),

    # ─── Saved Posts ───────────────────────────────────────
    path('saved/', views.saved_posts, name='saved_posts'),
    path('saved/collections/', views.saved_collections, name='saved_collections'),
    path('saved/save/', views.save_post, name='save_post'),
    path('saved/<int:pk>/', views.unsave_post, name='unsave_post'),

    # ─── Admin Stats ───────────────────────────────────────
    path('admin-stats/', views.admin_stats, name='admin_stats'),
]
