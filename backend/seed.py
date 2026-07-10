import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from api.models import User, Post

def seed():
    if User.objects.exists():
        print("Database already seeded")
        return

    print("Seeding database with dummy data...")

    u1 = User.objects.create(username='johndoe', handle='johndoe', name='John Doe', bio='Tech enthusiast & developer', avatar='https://i.pravatar.cc/150?u=johndoe')
    u2 = User.objects.create(username='janedoe', handle='janedoe', name='Jane Doe', bio='Designer and artist', avatar='https://i.pravatar.cc/150?u=janedoe')
    u3 = User.objects.create(username='alexsmith', handle='alexsmith', name='Alex Smith', bio='Music lover 🎵', avatar='https://i.pravatar.cc/150?u=alexsmith')

    Post.objects.create(user=u1, content='Just set up my new workspace! Feeling productive today 💻✨')
    Post.objects.create(user=u2, content='Working on some new UI designs. Can\'t wait to share them with you all! 🎨')
    Post.objects.create(user=u3, content='Listening to some great tunes today. What is everyone else listening to?')

    print("Database seeded successfully!")

if __name__ == '__main__':
    seed()
