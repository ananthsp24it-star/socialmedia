/* ═══════════════════════════════════════════════════════════════
   NEXUS SHARED COMPONENTS — Reusable UI Component Renderers
   ═══════════════════════════════════════════════════════════════ */

const NexusComponents = {
    
    /* ═══════════════════════════════════
       SIDEBAR NAVIGATION
       ═══════════════════════════════════ */
    renderSidebar(activePage = 'home') {
        const navItems = [
            { id: 'home', label: 'Home', icon: 'ph-house', href: 'index.html' },
            { id: 'explore', label: 'Explore', icon: 'ph-compass', href: 'explore.html' },
            { id: 'reels', label: 'Reels', icon: 'ph-video-camera', href: 'reels.html' },
            { id: 'messages', label: 'Messages', icon: 'ph-chat-circle-dots', href: 'messages.html', badge: 3 },
            { id: 'notifications', label: 'Notifications', icon: 'ph-bell', href: 'notifications.html', badge: 5 },
            { id: 'create', label: 'Create', icon: 'ph-plus-circle', href: 'create-post.html' },
            { id: 'saved', label: 'Saved', icon: 'ph-bookmark-simple', href: 'saved.html' },
            { id: 'profile', label: 'Profile', icon: 'ph-user', href: 'profile.html' },
        ];
        
        const bottomItems = [
            { id: 'settings', label: 'Settings', icon: 'ph-gear-six', href: 'settings.html' },
        ];
        
        return `
        <nav class="nx-sidebar" id="main-sidebar">
            <div class="nx-sidebar-inner">
                <a href="landing.html" class="nx-logo">
                    <div class="nx-logo-icon">
                        <i class="ph-fill ph-planet"></i>
                    </div>
                    <span class="nx-logo-text gradient-text">Nexus</span>
                </a>
                
                <div class="nx-nav-links">
                    ${navItems.map(item => `
                        <a href="${item.href}" class="nx-nav-item ${activePage === item.id ? 'active' : ''}" id="nav-${item.id}">
                            <i class="ph ${item.icon}"></i>
                            <span>${item.label}</span>
                            ${item.badge ? `<span class="nx-nav-badge">${item.badge}</span>` : ''}
                        </a>
                    `).join('')}
                </div>
                
                <div class="nx-nav-bottom">
                    ${bottomItems.map(item => `
                        <a href="${item.href}" class="nx-nav-item ${activePage === item.id ? 'active' : ''}">
                            <i class="ph ${item.icon}"></i>
                            <span>${item.label}</span>
                        </a>
                    `).join('')}
                    
                    <button class="nx-nav-item" data-theme-toggle>
                        <i class="ph ph-moon"></i>
                        <span>Theme</span>
                    </button>
                    
                    <div class="nx-sidebar-profile">
                        <img src="https://i.pravatar.cc/150?u=alex" alt="Profile" class="nx-avatar nx-avatar-sm">
                        <div class="nx-sidebar-profile-info">
                            <span class="nx-sidebar-profile-name">Alex Rivera</span>
                            <span class="nx-sidebar-profile-handle">@alexrivera</span>
                        </div>
                        <i class="ph ph-dots-three"></i>
                    </div>
                </div>
            </div>
        </nav>`;
    },
    
    /* ═══════════════════════════════════
       RIGHT SIDEBAR
       ═══════════════════════════════════ */
    renderRightSidebar() {
        const trendingHashtags = MockData.trendingHashtags.slice(0, 5);
        const suggestedUsers = MockData.users.slice(1, 5);
        
        return `
        <aside class="nx-right-sidebar">
            <!-- Search Bar -->
            <div class="nx-search-box">
                <i class="ph ph-magnifying-glass"></i>
                <input type="text" placeholder="Search Nexus..." class="nx-search-input" id="sidebar-search">
            </div>
            
            <!-- Trending -->
            <div class="nx-widget">
                <h3 class="nx-widget-title">
                    <i class="ph-fill ph-fire" style="color: var(--status-warning);"></i>
                    Trending Now
                </h3>
                <div class="nx-widget-list">
                    ${trendingHashtags.map((tag, i) => `
                        <a href="search.html?q=${encodeURIComponent(tag.tag)}" class="nx-trending-item">
                            <span class="nx-trending-rank">${i + 1}</span>
                            <div class="nx-trending-info">
                                <span class="nx-trending-tag">${tag.tag}</span>
                                <span class="nx-trending-count">${tag.posts} posts</span>
                            </div>
                        </a>
                    `).join('')}
                </div>
            </div>
            
            <!-- Suggestions -->
            <div class="nx-widget">
                <h3 class="nx-widget-title">Who to Follow</h3>
                <div class="nx-widget-list">
                    ${suggestedUsers.map(user => `
                        <div class="nx-suggestion-item">
                            <a href="profile.html?handle=${user.handle}" class="nx-suggestion-user">
                                <img src="${user.avatar}" alt="${user.name}" class="nx-avatar nx-avatar-sm">
                                <div class="nx-suggestion-info">
                                    <span class="nx-suggestion-name">${user.name} ${user.verified ? '<i class="ph-fill ph-seal-check nx-badge-verified"></i>' : ''}</span>
                                    <span class="nx-suggestion-handle">@${user.handle}</span>
                                </div>
                            </a>
                            <button class="nx-btn nx-btn-primary nx-btn-sm nx-follow-btn" onclick="this.textContent = this.textContent === 'Follow' ? 'Following' : 'Follow'; this.classList.toggle('nx-btn-secondary'); this.classList.toggle('nx-btn-primary');">Follow</button>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <!-- Footer Links -->
            <div class="nx-sidebar-footer">
                <a href="#">Terms</a>
                <a href="#">Privacy</a>
                <a href="#">Help</a>
                <a href="#">About</a>
                <span>© 2026 Nexus</span>
            </div>
        </aside>`;
    },
    
    /* ═══════════════════════════════════
       STORIES BAR
       ═══════════════════════════════════ */
    renderStoriesBar() {
        const stories = MockData.stories;
        return `
        <div class="nx-stories-bar">
            <!-- Your Story -->
            <a href="stories.html" class="nx-story-item">
                <div class="nx-story-avatar nx-story-add">
                    <img src="https://i.pravatar.cc/150?u=alex" alt="Your Story">
                    <div class="nx-story-add-icon"><i class="ph-bold ph-plus"></i></div>
                </div>
                <span class="nx-story-name">Your Story</span>
            </a>
            ${stories.map(story => `
                <a href="stories.html?id=${story.id}" class="nx-story-item">
                    <div class="nx-story-avatar ${story.viewed ? 'viewed' : ''}">
                        <img src="${story.avatar}" alt="${story.user}">
                    </div>
                    <span class="nx-story-name">${story.user.split(' ')[0]}</span>
                </a>
            `).join('')}
        </div>`;
    },
    
    /* ═══════════════════════════════════
       POST CARD (Enhanced)
       ═══════════════════════════════════ */
    renderPostCard(post) {
        const hasImage = post.image || post.images;
        const images = post.images || (post.image ? [post.image] : []);
        
        return `
        <article class="nx-post" id="post-${post.id}">
            <div class="nx-post-header">
                <a href="profile.html?handle=${post.handle}" class="nx-post-user">
                    <img src="${post.avatar}" alt="${post.name}" class="nx-avatar nx-avatar-md">
                    <div class="nx-post-meta">
                        <span class="nx-post-name">${post.name} ${post.verified ? '<i class="ph-fill ph-seal-check nx-badge-verified"></i>' : ''}</span>
                        <span class="nx-post-handle">@${post.handle} · ${post.timestamp || 'Just now'}${post.location ? ` · <i class="ph ph-map-pin"></i> ${post.location}` : ''}</span>
                    </div>
                </a>
                <button class="nx-btn nx-btn-ghost nx-btn-icon nx-post-menu-btn" onclick="NexusComponents.toggleDropdown(this)">
                    <i class="ph ph-dots-three"></i>
                </button>
                <div class="nx-dropdown-menu nx-post-dropdown">
                    <div class="nx-dropdown-item"><i class="ph ph-bookmark-simple"></i> Save Post</div>
                    <div class="nx-dropdown-item"><i class="ph ph-link"></i> Copy Link</div>
                    <div class="nx-dropdown-item"><i class="ph ph-eye-slash"></i> Hide Post</div>
                    <div class="nx-dropdown-divider"></div>
                    <div class="nx-dropdown-item danger"><i class="ph ph-flag"></i> Report</div>
                </div>
            </div>
            
            ${post.content ? `<div class="nx-post-content">${this.formatContent(post.content)}</div>` : ''}
            
            ${images.length > 0 ? `
                <div class="nx-post-media ${images.length > 1 ? 'nx-post-media-grid grid-' + Math.min(images.length, 4) : ''}">
                    ${images.slice(0, 4).map((img, i) => `
                        <div class="nx-post-image-wrapper" style="position:relative;" ondblclick="app.handlePostDoubleTap(this, '${post.id}')" onclick="app.showPostInLightbox('${images.join(',')}', ${i})">
                            <img src="${img}" alt="Post image" class="nx-post-image" loading="lazy">
                            ${i === 3 && images.length > 4 ? `<div class="nx-post-image-more">+${images.length - 4}</div>` : ''}
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            
            ${post.poll ? this.renderPoll(post.poll) : ''}
            
            <div class="nx-post-stats">
                <span id="post-likes-count-${post.id}">${post.likes_count || 0} likes</span>
                <span>${post.comments_count || 0} comments · ${post.shares || 0} shares</span>
            </div>
            
            <div class="nx-post-actions" style="position: relative;" onmouseleave="app.hideReactionsTray('${post.id}')">
                ${this.renderReactionsTray(post.id)}
                <button class="nx-action-btn ${post.is_liked ? 'liked' : ''}" 
                        onclick="NexusComponents.toggleLike(this)" 
                        onmouseenter="app.showReactionsTray('${post.id}')"
                        data-post-id="${post.id}"
                        id="like-btn-${post.id}">
                    <i class="${post.is_liked ? 'ph-fill' : 'ph'} ph-heart"></i>
                    <span class="like-label">${post.selectedReaction || 'Like'}</span>
                </button>
                <button class="nx-action-btn" onclick="NexusComponents.toggleComments('${post.id}')">
                    <i class="ph ph-chat-circle"></i>
                    <span>Comment</span>
                </button>
                <button class="nx-action-btn" onclick="NexusComponents.sharePost('${post.id}')">
                    <i class="ph ph-share-network"></i>
                    <span>Share</span>
                </button>
                <button class="nx-action-btn" onclick="app.savePostToCollections('${post.id}')">
                    <i class="ph ph-bookmark-simple"></i>
                    <span>Save</span>
                </button>
            </div>
            
            <div class="nx-comments-section" id="comments-${post.id}" style="display:none;">
                <div class="nx-comments-list" id="comments-list-${post.id}"></div>
                <div class="nx-comment-input-wrap">
                    <img src="https://i.pravatar.cc/150?u=alex" alt="" class="nx-avatar nx-avatar-xs">
                    <input type="text" placeholder="Write a comment..." class="nx-comment-input" id="comment-input-${post.id}" onkeydown="if(event.key==='Enter') NexusComponents.postComment('${post.id}')">
                    <button class="nx-btn nx-btn-primary nx-btn-sm" onclick="NexusComponents.postComment('${post.id}')">
                        <i class="ph ph-paper-plane-tilt"></i>
                    </button>
                </div>
            </div>
        </article>`;
    },
    
    /* ═══════════════════════════════════
       POLL COMPONENT
       ═══════════════════════════════════ */
    renderPoll(poll) {
        return `
        <div class="nx-poll">
            ${poll.options.map((opt, i) => `
                <button class="nx-poll-option" onclick="NexusComponents.votePoll(this, ${poll.totalVotes})">
                    <span class="nx-poll-option-text">${opt.text}</span>
                    <span class="nx-poll-option-percent">${opt.percent}%</span>
                    <div class="nx-poll-option-bar" style="width: 0%;" data-width="${opt.percent}%"></div>
                </button>
            `).join('')}
            <span class="nx-poll-info">${poll.totalVotes} votes · ${poll.timeLeft}</span>
        </div>`;
    },
    
    /* ═══════════════════════════════════
       TOAST NOTIFICATION
       ═══════════════════════════════════ */
    showToast(message, type = 'info', duration = 3000) {
        let container = document.querySelector('.nx-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'nx-toast-container';
            document.body.appendChild(container);
        }
        
        const icons = {
            success: 'ph-check-circle',
            error: 'ph-x-circle',
            warning: 'ph-warning',
            info: 'ph-info'
        };
        
        const toast = document.createElement('div');
        toast.className = `nx-toast nx-toast-${type}`;
        toast.innerHTML = `
            <i class="ph-fill ${icons[type]}" style="color: var(--status-${type === 'info' ? 'info' : type}); font-size: 20px;"></i>
            <span style="flex:1;">${message}</span>
            <button class="nx-btn nx-btn-ghost nx-btn-icon" style="width:28px;height:28px;" onclick="this.parentElement.remove()">
                <i class="ph ph-x" style="font-size:14px;"></i>
            </button>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },
    
    /* ═══════════════════════════════════
       MODAL
       ═══════════════════════════════════ */
    openModal(title, content, footer = '') {
        let overlay = document.getElementById('nx-modal-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'nx-modal-overlay';
            overlay.id = 'nx-modal-overlay';
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) NexusComponents.closeModal();
            });
            document.body.appendChild(overlay);
        }
        
        overlay.innerHTML = `
            <div class="nx-modal">
                <div class="nx-modal-header">
                    <h3>${title}</h3>
                    <button class="nx-btn nx-btn-ghost nx-btn-icon" onclick="NexusComponents.closeModal()">
                        <i class="ph ph-x"></i>
                    </button>
                </div>
                <div class="nx-modal-body">${content}</div>
                ${footer ? `<div class="nx-modal-footer">${footer}</div>` : ''}
            </div>
        `;
        
        requestAnimationFrame(() => overlay.classList.add('active'));
        document.body.style.overflow = 'hidden';
    },
    
    closeModal() {
        const overlay = document.getElementById('nx-modal-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
            setTimeout(() => overlay.remove(), 300);
        }
    },
    
    /* ═══════════════════════════════════
       UTILITY METHODS
       ═══════════════════════════════════ */
    formatContent(text) {
        if (!text) return '';
        // Escape HTML
        text = text.replace(/[&<>"']/g, tag => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[tag]));
        // Hashtags
        text = text.replace(/#(\w+)/g, '<a href="search.html?q=$1" class="nx-hashtag">#$1</a>');
        // Mentions
        text = text.replace(/@(\w+)/g, '<a href="profile.html?handle=$1" class="nx-mention">@$1</a>');
        // URLs
        text = text.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" class="nx-link" target="_blank">$1</a>');
        return text;
    },
    
    toggleDropdown(btn) {
        const menu = btn.nextElementSibling;
        const isOpen = menu.classList.contains('open');
        // Close all others
        document.querySelectorAll('.nx-post-dropdown.open').forEach(m => m.classList.remove('open'));
        if (!isOpen) menu.classList.add('open');
        
        // Close on outside click
        setTimeout(() => {
            document.addEventListener('click', function close(e) {
                if (!menu.contains(e.target) && e.target !== btn) {
                    menu.classList.remove('open');
                    document.removeEventListener('click', close);
                }
            });
        });
    },
    
    toggleLike(btn) {
        const icon = btn.querySelector('i');
        const isLiked = btn.classList.toggle('liked');
        
        if (isLiked) {
            icon.className = 'ph-fill ph-heart';
            btn.style.animation = 'heartBeat 0.6s';
            setTimeout(() => btn.style.animation = '', 600);
        } else {
            icon.className = 'ph ph-heart';
        }
    },
    
    toggleComments(postId) {
        const section = document.getElementById(`comments-${postId}`);
        if (section) {
            const isVisible = section.style.display !== 'none';
            section.style.display = isVisible ? 'none' : 'block';
        }
    },
    
    postComment(postId) {
        const input = document.getElementById(`comment-input-${postId}`);
        if (!input || !input.value.trim()) return;
        
        const list = document.getElementById(`comments-list-${postId}`);
        const comment = document.createElement('div');
        comment.className = 'nx-comment';
        comment.innerHTML = `
            <img src="https://i.pravatar.cc/150?u=alex" alt="" class="nx-avatar nx-avatar-xs">
            <div class="nx-comment-body">
                <a href="profile.html?handle=alexrivera" class="nx-comment-author">Alex Rivera</a>
                <p class="nx-comment-text">${this.formatContent(input.value)}</p>
                <div class="nx-comment-actions">
                    <span>Just now</span>
                    <button>Like</button>
                    <button>Reply</button>
                </div>
            </div>
        `;
        comment.style.animation = 'fadeInUp 0.3s ease';
        list.appendChild(comment);
        input.value = '';
        
        this.showToast('Comment posted!', 'success');
    },
    
    sharePost(postId) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(window.location.origin + `/index.html#post-${postId}`);
            this.showToast('Link copied to clipboard!', 'success');
        }
    },
    
    votePoll(btn, totalVotes) {
        const poll = btn.closest('.nx-poll');
        poll.querySelectorAll('.nx-poll-option').forEach(opt => {
            opt.classList.add('voted');
            opt.disabled = true;
            const bar = opt.querySelector('.nx-poll-option-bar');
            bar.style.width = bar.getAttribute('data-width');
        });
        btn.classList.add('selected');
    },
    
    /* ─── Format large numbers ─── */
    formatNumber(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    },
    
    /* ─── Create Post Element from Mock Data ─── */
    createMockPost(data) {
        const user = MockData.getUserById(data.userId) || MockData.getRandomUser();
        return this.renderPostCard({
            id: data.id || Math.random(),
            name: user.name,
            handle: user.handle,
            avatar: user.avatar,
            verified: user.verified,
            content: data.content,
            image: data.image,
            images: data.images,
            timestamp: data.timestamp || 'Just now',
            location: data.location,
            likes_count: data.likes || 0,
            comments_count: data.comments || 0,
            shares: data.shares || 0,
            is_liked: data.isLiked || false,
            poll: data.poll
        });
    },

    /* ─── Reactions Tray Overlay Markup ─── */
    renderReactionsTray(postId) {
        const emojis = [
            { char: '❤️', name: 'Love' },
            { char: '😂', name: 'Haha' },
            { char: '😮', name: 'Wow' },
            { char: '😢', name: 'Sad' },
            { char: '😡', name: 'Angry' }
        ];
        return `
        <div class="nx-reactions-overlay" id="reactions-overlay-${postId}">
            ${emojis.map(e => `
                <span class="nx-reaction-emoji nx-tooltip" data-tooltip="${e.name}" onclick="app.reactToPost('${postId}', '${e.char}', '${e.name}')">${e.char}</span>
            `).join('')}
        </div>`;
    },

    /* ─── Call Dialog Overlay Markup ─── */
    renderCallOverlay(user, isVideo = false) {
        return `
        <div class="nx-call-overlay" id="nx-call-overlay">
            <div style="text-align: center; color: white;">
                <div class="nx-call-avatar-wrap" style="margin: 0 auto 20px;">
                    <img src="${user.avatar}" alt="${user.name}">
                    <div class="nx-call-pulse"></div>
                </div>
                <h2 style="font-family: var(--font-display); font-size: 28px; font-weight:700; margin-bottom:5px;">${user.name}</h2>
                <span style="font-size: 14px; color: var(--text-secondary); letter-spacing: 1px;" id="call-status">RINGING...</span>
            </div>
            
            <div style="display:flex; flex-direction:column; align-items:center; gap:20px;">
                <div id="call-duration-timer" style="display:none; font-family:var(--font-display); font-size: 20px; font-weight:600; color:var(--accent-secondary);">00:00</div>
                <div class="nx-call-actions">
                    <button class="nx-call-btn nx-call-btn-secondary"><i class="ph ph-microphone-slash"></i></button>
                    ${isVideo ? `<button class="nx-call-btn nx-call-btn-secondary"><i class="ph ph-video-camera-slash"></i></button>` : ''}
                    <button class="nx-call-btn nx-call-btn-decline" onclick="app.endCall()"><i class="ph ph-phone-disconnect"></i></button>
                </div>
            </div>
        </div>`;
    },

    /* ─── Media Viewer Lightbox Markup ─── */
    renderLightbox() {
        return `
        <div class="nx-lightbox-overlay" id="nx-lightbox-overlay">
            <button class="nx-lightbox-close" onclick="app.closeLightbox()"><i class="ph ph-x"></i></button>
            <button class="nx-lightbox-nav nx-lightbox-prev" onclick="app.prevLightbox()"><i class="ph ph-caret-left"></i></button>
            
            <div class="nx-lightbox-content">
                <img id="nx-lightbox-image" class="nx-lightbox-media" src="" style="transform: scale(1) rotate(0deg);">
            </div>
            
            <button class="nx-lightbox-nav nx-lightbox-next" onclick="app.nextLightbox()"><i class="ph ph-caret-right"></i></button>
            
            <div class="nx-lightbox-toolbar">
                <button class="nx-lightbox-btn" onclick="app.zoomLightbox(0.1)" title="Zoom In"><i class="ph ph-magnifying-glass-plus"></i></button>
                <button class="nx-lightbox-btn" onclick="app.zoomLightbox(-0.1)" title="Zoom Out"><i class="ph ph-magnifying-glass-minus"></i></button>
                <button class="nx-lightbox-btn" onclick="app.rotateLightbox()" title="Rotate"><i class="ph ph-arrows-clockwise"></i></button>
                <button class="nx-lightbox-btn" onclick="app.downloadLightbox()" title="Download"><i class="ph ph-download-simple"></i></button>
                <button class="nx-lightbox-btn" onclick="app.shareLightbox()" title="Share"><i class="ph ph-share-network"></i></button>
            </div>
        </div>`;
    }
};
