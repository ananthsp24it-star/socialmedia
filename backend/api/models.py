"""
Nexus Models — Minimal Django ORM models.

Architecture:
  - Django's SQLite handles only: admin login, sessions, migrations tracking.
  - All social data (posts, follows, messages, etc.) lives in MongoDB Atlas
    and is managed directly via pymongo in views.py + mongodb.py.
  - Only the User model is kept here so Django admin works.
"""

from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """
    Extended Django User — stored in SQLite for admin/session use only.
    Social profile data is mirrored in MongoDB Atlas 'users' collection.
    """
    handle     = models.CharField(max_length=150, unique=True, blank=True)
    name       = models.CharField(max_length=255, blank=True)
    bio        = models.TextField(blank=True)
    avatar     = models.URLField(max_length=500, blank=True, default='https://i.pravatar.cc/150?u=default')
    location   = models.CharField(max_length=255, blank=True)
    website    = models.URLField(max_length=500, blank=True)
    occupation = models.CharField(max_length=255, blank=True)
    education  = models.CharField(max_length=255, blank=True)
    verified   = models.BooleanField(default=False)
    gender     = models.CharField(max_length=20, blank=True)
    mobile     = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    class Meta:
        db_table = 'users'

    def save(self, *args, **kwargs):
        if not self.handle:
            self.handle = self.username
        if not self.name:
            self.name = f"{self.first_name} {self.last_name}".strip() or self.username
        super().save(*args, **kwargs)

    def __str__(self):
        return self.handle or self.username
