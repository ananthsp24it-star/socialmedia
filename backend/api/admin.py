from django.contrib import admin
from .models import (
    User, Post, Comment, Like, Follow,
    Story, Reel, ReelLike, Notification,
    Conversation, Message, MarketplaceItem, Event, SavedPost
)


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ['id', 'handle', 'name', 'email', 'verified', 'date_joined']
    search_fields = ['handle', 'name', 'email']
    list_filter = ['verified', 'gender']


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'content_preview', 'timestamp']
    search_fields = ['content', 'user__handle']
    list_filter = ['timestamp']

    def content_preview(self, obj):
        return obj.content[:60]
    content_preview.short_description = 'Content'


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'post', 'content', 'timestamp']
    search_fields = ['content', 'user__handle']


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'post', 'timestamp']


@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    list_display = ['id', 'follower', 'following', 'timestamp']


@admin.register(Story)
class StoryAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'caption', 'timestamp']


@admin.register(Reel)
class ReelAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'caption', 'views', 'timestamp']


@admin.register(ReelLike)
class ReelLikeAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'reel', 'timestamp']


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['id', 'recipient', 'sender', 'type', 'read', 'timestamp']
    list_filter = ['type', 'read']


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ['id', 'created_at', 'updated_at']


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ['id', 'sender', 'conversation', 'text_preview', 'timestamp']
    search_fields = ['text', 'sender__handle']

    def text_preview(self, obj):
        return obj.text[:60]
    text_preview.short_description = 'Message'


@admin.register(MarketplaceItem)
class MarketplaceItemAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'price', 'seller', 'condition', 'active', 'timestamp']
    list_filter = ['condition', 'active', 'category']


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'date', 'location', 'organizer']


@admin.register(SavedPost)
class SavedPostAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'post', 'collection_name', 'timestamp']
