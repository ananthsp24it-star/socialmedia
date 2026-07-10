"""
MongoDB Atlas connection utility.
Provides a singleton pymongo client and collection accessors.
Import `db` from this module to access any MongoDB collection directly.

Usage:
    from .mongodb import db
    posts = db['posts'].find({})
"""

import pymongo
from django.conf import settings

_client = None


def get_client():
    """Return a cached MongoClient connected to Atlas."""
    global _client
    if _client is None:
        _client = pymongo.MongoClient(settings.MONGODB_URI)
    return _client


def get_db():
    """Return the nexus MongoDB database handle."""
    return get_client()[settings.MONGODB_DB_NAME]


# Convenience shorthand: from .mongodb import db
db = get_db()
