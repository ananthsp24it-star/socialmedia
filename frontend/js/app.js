/* ═══════════════════════════════════════════════════════════════
   NEXUS APPLICATION CONTROLLER — Front-End Operations & APIs
   ═══════════════════════════════════════════════════════════════ */

const app = {
    currentUser: null,
    backendConnected: false,
    activeProfileUser: null,
    activeConversationId: null,
    activeConversationUserId: null,

    // ─────────────────────────────────────────────
    //  APP BOOTSTRAP
    // ─────────────────────────────────────────────
    async init() {
        // 1. Detect Current User (Backend first)
        await this.detectUserContext();

        // 2. Render Shared Layouts (Sidebar, Right Panel)
        this.renderSharedLayouts();

        // 3. Dispatch Page-Specific Initializer
        this.dispatchPageController();

        // 4. Start polling for new messages & notifications if logged in
        if (this.currentUser) {
            this.startLivePolls();
        }
    },

    async detectUserContext() {
        const pageId = this.getCurrentPageId();
        const isAuthPage = ['login', 'register', 'landing'].includes(pageId);

        try {
            if (api.isLoggedIn()) {
                const user = await api.getCurrentUser();
                if (user && user.handle) {
                    this.currentUser = user;
                    this.backendConnected = true;
                    api.currentUserId = user.id;
                }
            } else if (!isAuthPage) {
                // Redirect to login if not authenticated and not on an auth/landing page
                window.location.href = 'login.html';
            }
        } catch (e) {
            console.error('Django backend connection failed or token invalid.', e);
            if (!isAuthPage) {
                api.clearTokens();
                window.location.href = 'login.html';
            }
        }
    },

    renderSharedLayouts() {
        const pageId = this.getCurrentPageId();
        if (['login', 'register', 'landing'].includes(pageId)) return;
        
        // Inject Sidebar if container exists
        const sidebarContainer = document.getElementById('sidebar-container');
        if (sidebarContainer) {
            sidebarContainer.innerHTML = NexusComponents.renderSidebar(pageId);
        }

        // Inject Right Sidebar if container exists
        const rightContainer = document.getElementById('right-sidebar-container');
        if (rightContainer) {
            rightContainer.innerHTML = NexusComponents.renderRightSidebar();
        }

        // Populate header user profile details dynamically
        const userHeaderProfile = document.querySelectorAll('.user-header-profile');
        userHeaderProfile.forEach(el => {
            if (this.currentUser) {
                const img = el.querySelector('img') || el;
                if (img) img.src = this.currentUser.avatar || 'https://i.pravatar.cc/150?u=nexus';
            }
        });

        // Apply theme toggle binding in dynamic header/sidebar
        setTimeout(() => {
            document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
                btn.onclick = () => NexusTheme.toggle();
            });
            this.updateThemeToggler();
        }, 100);
    },

    updateThemeToggler() {
        document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
            const icon = btn.querySelector('i');
            if (icon) {
                icon.className = NexusTheme.isDark() ? 'ph ph-sun' : 'ph ph-moon';
            }
        });
    },

    getCurrentPageId() {
        const path = window.location.pathname;
        if (path.includes('profile.html')) return 'profile';
        if (path.includes('explore.html')) return 'explore';
        if (path.includes('reels.html')) return 'reels';
        if (path.includes('messages.html')) return 'messages';
        if (path.includes('notifications.html')) return 'notifications';
        if (path.includes('create-post.html')) return 'create';
        if (path.includes('saved.html')) return 'saved';
        if (path.includes('settings.html')) return 'settings';
        if (path.includes('admin.html')) return 'admin';
        if (path.includes('marketplace.html')) return 'marketplace';
        if (path.includes('events.html')) return 'events';
        if (path.includes('login.html')) return 'login';
        if (path.includes('register.html')) return 'register';
        if (path.includes('landing.html')) return 'landing';
        return 'home'; // index.html or root
    },

    dispatchPageController() {
        const pageId = this.getCurrentPageId();
        
        switch (pageId) {
            case 'home':
                this.initHomePage();
                break;
            case 'profile':
                this.initProfilePage();
                break;
            case 'explore':
                this.initExplorePage();
                break;
            case 'reels':
                this.initReelsPage();
                break;
            case 'messages':
                this.initMessagesPage();
                break;
            case 'notifications':
                this.initNotificationsPage();
                break;
            case 'saved':
                this.initSavedPage();
                break;
            case 'settings':
                this.initSettingsPage();
                break;
            case 'admin':
                this.initAdminPage();
                break;
            case 'marketplace':
                this.initMarketplacePage();
                break;
            case 'events':
                this.initEventsPage();
                break;
        }
    },

    // ─────────────────────────────────────────────
    //  HOME FEED PAGE
    // ─────────────────────────────────────────────
    async initHomePage() {
        // Render Stories
        await this.loadStories();

        // Bind Post Creation Actions
        const postInput = document.getElementById('post-input');
        const postBtn = document.getElementById('post-btn');
        if (postBtn && postInput) {
            postBtn.onclick = () => this.handleCreateFeedPost(postInput.value);
            postInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && e.ctrlKey) this.handleCreateFeedPost(postInput.value);
            });
        }

        // Render Feed
        await this.loadFeed();
    },

    async loadStories() {
        const storiesContainer = document.getElementById('stories-container');
        if (!storiesContainer) return;

        try {
            const apiStories = await api.getStories();
            // Group stories by user for horizontal story ring lists
            const usersMap = {};
            apiStories.forEach(s => {
                if (!usersMap[s.user]) {
                    usersMap[s.user] = {
                        userId: s.user,
                        name: s.user_name,
                        handle: s.user_handle,
                        avatar: s.user_avatar,
                        hasUnviewed: false,
                        stories: []
                    };
                }
                usersMap[s.user].stories.push(s);
                if (!s.viewed) {
                    usersMap[s.user].hasUnviewed = true;
                }
            });

            const storyUsers = Object.values(usersMap);
            if (storyUsers.length === 0) {
                storiesContainer.innerHTML = `
                    <div style="display:flex; gap:15px; align-items:center; padding: 5px;">
                        <div class="nx-story-ring active" onclick="app.showAddStoryModal()">
                            <div class="nx-story-avatar-wrap">
                                <img src="${this.currentUser.avatar}" alt="My Avatar">
                                <span class="nx-story-add-badge"><i class="ph ph-plus"></i></span>
                            </div>
                            <span class="nx-story-username">Add Story</span>
                        </div>
                    </div>
                `;
                return;
            }

            let storiesHTML = `
                <div class="nx-story-ring active" onclick="app.showAddStoryModal()" style="margin-right:15px;">
                    <div class="nx-story-avatar-wrap">
                        <img src="${this.currentUser.avatar}" alt="My Avatar">
                        <span class="nx-story-add-badge"><i class="ph ph-plus"></i></span>
                    </div>
                    <span class="nx-story-username">Add Story</span>
                </div>
            `;

            storyUsers.forEach(user => {
                storiesHTML += `
                    <div class="nx-story-ring ${user.hasUnviewed ? 'active' : 'viewed'}" onclick="app.viewUserStories('${user.handle}')">
                        <div class="nx-story-avatar-wrap">
                            <img src="${user.avatar || 'https://i.pravatar.cc/150?u=' + user.handle}" alt="${user.name}">
                        </div>
                        <span class="nx-story-username">${user.name.split(' ')[0]}</span>
                    </div>
                `;
            });

            storiesContainer.innerHTML = storiesHTML;
        } catch (e) {
            console.error('Failed loading stories', e);
        }
    },

    showAddStoryModal() {
        const body = `
            <div style="display:flex; flex-direction:column; gap:15px;">
                <input type="text" id="story-image-url" class="nx-input" placeholder="Enter image URL..." value="https://picsum.photos/400/700?random=${Math.floor(Math.random()*100)}">
                <input type="text" id="story-caption" class="nx-input" placeholder="Caption (optional)...">
                <button class="nx-btn nx-btn-primary" onclick="app.submitNewStory()">Publish Story</button>
            </div>
        `;
        NexusComponents.openModal('Add New Story', body);
    },

    async submitNewStory() {
        const imgUrl = document.getElementById('story-image-url').value.trim();
        const caption = document.getElementById('story-caption').value.trim();
        if (!imgUrl) return;

        try {
            await api.createStory(imgUrl, caption);
            NexusComponents.closeModal();
            NexusComponents.showToast('Story posted successfully!', 'success');
            await this.loadStories();
        } catch (e) {
            console.error(e);
            NexusComponents.showToast('Failed to post story', 'error');
        }
    },

    async viewUserStories(handle) {
        try {
            const profile = await api.getUserProfile(handle);
            const userStories = await api.getStories();
            const filtered = userStories.filter(s => s.user_handle === handle);

            if (filtered.length === 0) return;

            // Mark stories as viewed sequentially
            for (let story of filtered) {
                await api.viewStory(story.id);
            }

            this.loadStories(); // Refresh rings

            // Display lightbox story carousel
            this.lightboxImages = filtered.map(s => s.image);
            this.lightboxIndex = 0;
            this.showPostInLightbox(this.lightboxImages.join(','), 0);
        } catch (e) {
            console.error(e);
        }
    },

    async loadFeed() {
        const container = document.getElementById('feed-container');
        if (!container) return;

        container.innerHTML = this.skeletonHTML(3);

        try {
            const posts = await api.getFeed();
            container.innerHTML = '';
            if (posts.length === 0) {
                this.renderEmptyFeed(container);
            } else {
                posts.forEach(post => {
                    container.appendChild(this.createPostDOMElement(post));
                });
            }
        } catch (e) {
            console.error('Failed loading feed', e);
            this.renderEmptyFeed(container);
        }
    },

    async handleCreateFeedPost(content) {
        const input = document.getElementById('post-input');
        const previewImg = document.getElementById('post-preview-img');
        const hasImage = previewImg && previewImg.src && document.getElementById('post-preview-container').style.display !== 'none';
        
        if (!content.trim() && !hasImage) return;

        try {
            const imgUrl = hasImage ? previewImg.src : '';
            await api.createPost(content, imgUrl);
            if (input) input.value = '';
            if (window.cancelPostFile) window.cancelPostFile();
            const previewCont = document.getElementById('post-preview-container');
            if (previewCont) previewCont.style.display = 'none';
            
            NexusComponents.showToast('Post created successfully!', 'success');
            await this.loadFeed();
        } catch (e) {
            console.error(e);
            NexusComponents.showToast('Error creating post', 'error');
        }
    },

    createPostDOMElement(post) {
        const data = {
            id: post.id,
            name: post.name || 'User',
            handle: post.handle || 'user',
            avatar: post.avatar || 'https://i.pravatar.cc/150?u=user',
            verified: post.verified,
            content: post.content,
            image: post.image,
            likes_count: post.likes_count,
            comments_count: post.comments_count,
            is_liked: post.is_liked,
            is_saved: post.is_saved,
            timestamp: api.timeAgo(post.timestamp)
        };
        const temp = document.createElement('div');
        temp.innerHTML = NexusComponents.renderPostCard(data);
        return temp.firstElementChild;
    },

    renderEmptyFeed(container) {
        container.innerHTML = `
            <div style="padding: 60px 24px; text-align: center; color: var(--text-secondary);">
                <i class="ph ph-newspaper" style="font-size: 48px; display: block; margin-bottom: 12px; opacity: 0.3;"></i>
                No feed posts available right now.
            </div>`;
    },

    // ─────────────────────────────────────────────
    //  PROFILE PAGE
    // ─────────────────────────────────────────────
    async initProfilePage() {
        const urlParams = new URLSearchParams(window.location.search);
        let handle = urlParams.get('handle') || this.currentUser.handle;
        
        const feedContainer = document.getElementById('feed-container');
        const headerContainer = document.getElementById('profile-header-container');

        try {
            const profileUser = await api.getUserProfile(handle);
            this.activeProfileUser = profileUser;

            // Render Header
            if (headerContainer) {
                headerContainer.innerHTML = `
                    <div class="nx-profile-cover" style="background-image: url('https://picsum.photos/1200/400?random=${profileUser.id}')"></div>
                    <div class="nx-profile-header">
                        <div class="nx-profile-top">
                            <div class="nx-profile-avatar-wrap">
                                <img src="${profileUser.avatar}" alt="${profileUser.name}">
                            </div>
                            <div class="nx-profile-actions">
                                ${profileUser.id === this.currentUser.id ? `
                                    <a href="settings.html" class="nx-btn nx-btn-secondary"><i class="ph ph-pencil"></i> Edit Profile</a>
                                ` : `
                                    <button class="nx-btn ${profileUser.is_following ? 'nx-btn-secondary' : 'nx-btn-primary'}" onclick="app.handleProfileFollow(this, '${profileUser.handle}')">
                                        ${profileUser.is_following ? 'Following' : 'Follow'}
                                    </button>
                                    <button class="nx-btn nx-btn-secondary" onclick="app.startProfileChat(${profileUser.id})"><i class="ph ph-paper-plane"></i> Message</button>
                                `}
                            </div>
                        </div>
                        <div class="nx-profile-info">
                            <h2 class="nx-profile-name">${profileUser.name} ${profileUser.verified ? '<i class="ph-fill ph-seal-check nx-badge-verified"></i>' : ''}</h2>
                            <span class="nx-profile-handle">@${profileUser.handle}</span>
                            <p class="nx-profile-bio">${profileUser.bio || 'No bio yet.'}</p>
                            <div class="nx-profile-details">
                                <span><i class="ph ph-briefcase"></i> ${profileUser.occupation || 'Member'}</span>
                                <span><i class="ph ph-map-pin"></i> ${profileUser.location || 'Unknown'}</span>
                                <span><i class="ph ph-link"></i> <a href="${profileUser.website || '#'}" target="_blank" class="nx-link">${profileUser.website || 'nexus.space'}</a></span>
                            </div>
                            <div class="nx-profile-stats">
                                <div class="nx-profile-stat">
                                    <span class="nx-profile-stat-value">${profileUser.posts_count || 0}</span>
                                    <span class="nx-profile-stat-label">posts</span>
                                </div>
                                <div class="nx-profile-stat">
                                    <span id="profile-followers-val" class="nx-profile-stat-value">${NexusComponents.formatNumber(profileUser.followers_count || 0)}</span>
                                    <span class="nx-profile-stat-label">followers</span>
                                </div>
                                <div class="nx-profile-stat">
                                    <span class="nx-profile-stat-value">${NexusComponents.formatNumber(profileUser.following_count || 0)}</span>
                                    <span class="nx-profile-stat-label">following</span>
                                </div>
                            </div>
                        </div>
                    </div>`;
            }

            // Render Tab List
            const tabsContainer = document.getElementById('profile-tabs');
            if (tabsContainer) {
                tabsContainer.innerHTML = `
                    <div class="nx-tabs">
                        <button class="nx-tab active" onclick="app.switchProfileTab(this, 'posts')">Posts</button>
                        <button class="nx-tab" onclick="app.switchProfileTab(this, 'reels')">Reels</button>
                        <button class="nx-tab" onclick="app.switchProfileTab(this, 'saved')">Saved</button>
                        <button class="nx-tab" onclick="app.switchProfileTab(this, 'about')">About</button>
                    </div>`;
            }

            // Populate Posts
            if (feedContainer) {
                feedContainer.innerHTML = '';
                if (profileUser.posts && profileUser.posts.length > 0) {
                    profileUser.posts.forEach(post => {
                        feedContainer.appendChild(this.createPostDOMElement(post));
                    });
                } else {
                    feedContainer.innerHTML = `
                        <div style="padding:60px 24px; text-align:center; color:var(--text-secondary);">
                            <i class="ph ph-newspaper" style="font-size:48px; display:block; margin-bottom:12px; opacity:0.3;"></i>
                            No posts yet.
                        </div>`;
                }
            }

        } catch (e) {
            console.error('Profile loading error', e);
            if (headerContainer) headerContainer.innerHTML = `<p style="color:var(--danger-color); padding: 40px;">Failed to load user profile.</p>`;
        }
    },

    async handleProfileFollow(btn, handle) {
        try {
            const res = await api.toggleFollow(handle);
            if (res.action === 'followed') {
                btn.textContent = 'Following';
                btn.className = 'nx-btn nx-btn-secondary';
                NexusComponents.showToast(`Followed @${handle}`, 'success');
            } else {
                btn.textContent = 'Follow';
                btn.className = 'nx-btn nx-btn-primary';
                NexusComponents.showToast(`Unfollowed @${handle}`, 'info');
            }
            const countEl = document.getElementById('profile-followers-val');
            if (countEl) {
                countEl.textContent = NexusComponents.formatNumber(res.followers_count);
            }
        } catch (e) {
            console.error(e);
        }
    },

    async startProfileChat(userId) {
        try {
            const conv = await api.startConversation(userId, '');
            window.location.href = `messages.html?conv=${conv.id}`;
        } catch (e) {
            console.error(e);
            NexusComponents.showToast('Could not initialize direct chat', 'error');
        }
    },

    switchProfileTab(tabEl, tabId) {
        document.querySelectorAll('.nx-tab').forEach(t => t.classList.remove('active'));
        tabEl.classList.add('active');
        
        const container = document.getElementById('feed-container');
        if (!container) return;

        if (tabId === 'posts') {
            this.initProfilePage();
        } else {
            this.loadProfileTabContent(tabId, this.activeProfileUser || this.currentUser);
        }
    },

    // ─────────────────────────────────────────────
    //  EXPLORE PAGE
    // ─────────────────────────────────────────────
    async initExplorePage() {
        const categoryContainer = document.getElementById('category-pills');
        if (categoryContainer) {
            categoryContainer.innerHTML = MockData.exploreCategories.map((c, i) => `
                <button class="nx-category-pill ${i === 0 ? 'active' : ''}" onclick="app.switchExploreCategory(this, '${c}')">${c}</button>
            `).join('');
        }

        await this.loadExploreGrid();
    },

    async loadExploreGrid() {
        const grid = document.getElementById('explore-grid');
        if (!grid) return;

        try {
            const posts = await api.getExplorePosts();
            if (posts.length === 0) {
                grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:var(--text-secondary); padding:40px;">No explore content available.</div>`;
                return;
            }
            grid.innerHTML = posts.map(post => `
                <div class="nx-explore-item" onclick="app.viewPostDetail(${post.id})">
                    <img src="${post.image || 'https://picsum.photos/400/400?random=' + post.id}" alt="" loading="lazy">
                    <div class="nx-explore-overlay">
                        <span><i class="ph-fill ph-heart"></i> ${NexusComponents.formatNumber(post.likes_count)}</span>
                        <span><i class="ph-fill ph-chat-circle"></i> ${NexusComponents.formatNumber(post.comments_count)}</span>
                    </div>
                </div>
            `).join('');
        } catch (e) {
            console.error(e);
        }
    },

    switchExploreCategory(pill, category) {
        document.querySelectorAll('.nx-category-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.loadExploreGrid(); // In dynamic backend, we'd search or filter by category tag
    },

    async viewPostDetail(id) {
        try {
            const comments = await api.getComments(id);
            // Render comments list in lightbox modal
            const commentItems = comments.map(c => `
                <div class="nx-comment" style="display:flex; gap:10px; margin-bottom:12px;">
                    <img src="${c.author_avatar}" class="nx-avatar nx-avatar-xs">
                    <div class="nx-comment-body">
                        <strong style="font-size:12px;">${c.author_name}</strong>
                        <span style="color:var(--text-secondary); font-size:12px; margin-left:5px;">@${c.author_handle}</span>
                        <p style="font-size:12px; margin-top:2px; color:var(--text-primary);">${c.content}</p>
                    </div>
                </div>
            `).join('');

            const detailHTML = `
                <div style="display:grid; grid-template-columns: 1.2fr 1fr; gap: 20px;">
                    <img src="https://picsum.photos/600/600?random=${id}" style="width:100%; border-radius: var(--radius-lg); object-fit:cover;">
                    <div style="display:flex; flex-direction:column; justify-content:space-between; height:450px;">
                        <div style="overflow-y:auto; flex:1; padding-right:5px;">
                            <h4 style="margin-bottom:15px; font-weight:700;">Comments</h4>
                            <div id="modal-comments-list">${commentItems || '<p style="color:var(--text-secondary); font-size:12px;">No comments yet.</p>'}</div>
                        </div>
                        <div class="nx-comment-input-wrap" style="border-top: 1px solid var(--border-subtle); padding-top:15px; display:flex; gap:10px;">
                            <input type="text" id="modal-comment-input" placeholder="Add a comment..." class="nx-comment-input" style="flex:1;">
                            <button class="nx-btn nx-btn-primary nx-btn-sm" onclick="app.postModalComment(${id})">Post</button>
                        </div>
                    </div>
                </div>
            `;
            NexusComponents.openModal('Post Details', detailHTML);
        } catch (e) {
            console.error(e);
        }
    },

    async postModalComment(postId) {
        const input = document.getElementById('modal-comment-input');
        if (!input || !input.value.trim()) return;

        try {
            await api.createComment(postId, input.value.trim());
            input.value = '';
            this.viewPostDetail(postId); // Refresh modal content
            NexusComponents.showToast('Comment posted!', 'success');
        } catch (e) {
            console.error(e);
        }
    },

    // ─────────────────────────────────────────────
    //  REELS PAGE
    // ─────────────────────────────────────────────
    async initReelsPage() {
        const container = document.getElementById('reels-container');
        if (!container) return;

        try {
            const reels = await api.getReels();
            if (reels.length === 0) {
                container.innerHTML = `<div style="text-align:center; padding:80px 20px; color:var(--text-secondary);">No Reels posted yet.</div>`;
                return;
            }
            container.innerHTML = reels.map(reel => `
                <div class="nx-reel">
                    <img class="nx-reel-video" src="${reel.thumbnail || 'https://picsum.photos/300/500?random=' + reel.id}" alt="Reel Video">
                    <div class="nx-reel-overlay">
                        <div class="nx-reel-user">
                            <img src="${reel.user_avatar}" alt="${reel.user_name}">
                            <span class="nx-reel-username">@${reel.user_handle}</span>
                        </div>
                        <p class="nx-reel-caption">${reel.caption}</p>
                        <div class="nx-reel-music">
                            <i class="ph ph-music-note"></i> ${reel.music || 'Original Audio'}
                        </div>
                    </div>
                    <div class="nx-reel-actions">
                        <button class="nx-reel-action" onclick="app.handleReelLike(this, ${reel.id})">
                            <i class="${reel.is_liked ? 'ph-fill ph-heart' : 'ph ph-heart'}" style="${reel.is_liked ? 'color:var(--like-color);' : ''}"></i>
                            <span>${reel.likes_count}</span>
                        </button>
                        <button class="nx-reel-action" onclick="app.showReelComments(${reel.id})">
                            <i class="ph ph-chat-circle"></i>
                            <span>${reel.comments_count}</span>
                        </button>
                        <button class="nx-reel-action" onclick="NexusComponents.showToast('Reel shared!', 'success')">
                            <i class="ph ph-share-network"></i>
                            <span>Share</span>
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (e) {
            console.error(e);
        }
    },

    async handleReelLike(btn, reelId) {
        try {
            const res = await api.toggleReelLike(reelId);
            const icon = btn.querySelector('i');
            const span = btn.querySelector('span');
            span.textContent = res.likes_count;
            if (res.action === 'liked') {
                icon.className = 'ph-fill ph-heart';
                icon.style.color = 'var(--like-color)';
            } else {
                icon.className = 'ph ph-heart';
                icon.style.color = '';
            }
        } catch (e) {
            console.error(e);
        }
    },

    async showReelComments(reelId) {
        // Simple comment view for reels
        this.viewPostDetail(reelId);
    },

    // ─────────────────────────────────────────────
    //  MESSAGES PAGE
    // ─────────────────────────────────────────────
    async initMessagesPage() {
        const urlParams = new URLSearchParams(window.location.search);
        const convId = urlParams.get('conv');

        await this.loadConversations(convId);

        // Bind Send Button
        const sendBtn = document.getElementById('chat-send-btn');
        const input = document.getElementById('chat-input-box');
        if (sendBtn && input) {
            sendBtn.onclick = () => this.sendChatMessage();
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.sendChatMessage();
            });
        }
    },

    async loadConversations(selectConvId = null) {
        const chatList = document.getElementById('chat-list-container');
        if (!chatList) return;

        try {
            const conversations = await api.getConversations();
            if (conversations.length === 0) {
                chatList.innerHTML = `<p style="padding:20px; color:var(--text-secondary); text-align:center;">No conversations yet.</p>`;
                return;
            }

            chatList.innerHTML = conversations.map(c => {
                const user = c.other_user;
                const last = c.last_message;
                const isActive = selectConvId && Number(c.id) === Number(selectConvId);
                if (isActive) {
                    this.activeConversationId = c.id;
                    this.activeConversationUserId = user.id;
                    document.getElementById('chat-header-name').textContent = user.name;
                    document.getElementById('chat-header-avatar').src = user.avatar;
                }
                return `
                    <div class="nx-chat-item ${isActive ? 'active' : ''}" onclick="app.selectConversation(this, ${c.id}, ${user.id}, '${user.name}', '${user.avatar}')">
                        <div class="nx-chat-item-avatar">
                            <img src="${user.avatar || 'https://i.pravatar.cc/150?u=' + user.handle}" class="nx-avatar nx-avatar-md">
                        </div>
                        <div class="nx-chat-item-info">
                            <div style="display:flex; justify-content:space-between; align-items:baseline;">
                                <span class="nx-chat-item-name">${user.name}</span>
                                <span class="nx-chat-item-time">${last ? api.timeAgo(last.timestamp) : ''}</span>
                            </div>
                            <p class="nx-chat-item-last">${last ? last.text : 'Start chatting!'}</p>
                        </div>
                        ${c.unread_count > 0 ? `<span class="nx-chat-item-unread">${c.unread_count}</span>` : ''}
                    </div>
                `;
            }).join('');

            if (this.activeConversationId) {
                await this.renderChatMessages();
            }
        } catch (e) {
            console.error(e);
        }
    },

    async selectConversation(element, id, userId, name, avatar) {
        document.querySelectorAll('.nx-chat-item').forEach(el => el.classList.remove('active'));
        element.classList.add('active');
        
        this.activeConversationId = id;
        this.activeConversationUserId = userId;
        document.getElementById('chat-header-name').textContent = name;
        document.getElementById('chat-header-avatar').src = avatar;
        
        await this.renderChatMessages();
    },

    async renderChatMessages() {
        const container = document.getElementById('chat-messages-container');
        if (!container || !this.activeConversationId) return;

        try {
            const messages = await api.getMessages(this.activeConversationId);
            container.innerHTML = messages.map(msg => `
                <div class="nx-message ${msg.sender === this.currentUser.id ? 'sent' : ''}">
                    <div class="nx-message-bubble">${msg.text}</div>
                    <span class="nx-message-time">${new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
            `).join('');
            
            // Scroll to bottom
            container.scrollTop = container.scrollHeight;
        } catch (e) {
            console.error(e);
        }
    },

    async sendChatMessage() {
        const input = document.getElementById('chat-input-box');
        if (!input || !input.value.trim() || !this.activeConversationId) return;

        try {
            await api.sendMessage(this.activeConversationId, input.value.trim());
            input.value = '';
            await this.renderChatMessages();
        } catch (e) {
            console.error(e);
        }
    },

    // ─────────────────────────────────────────────
    //  NOTIFICATIONS PAGE
    // ─────────────────────────────────────────────
    async initNotificationsPage() {
        const container = document.getElementById('notifications-container');
        if (!container) return;

        try {
            const notifs = await api.getNotifications();
            if (notifs.length === 0) {
                container.innerHTML = `<div style="text-align:center; padding:80px; color:var(--text-secondary);">You're all caught up!</div>`;
                return;
            }
            container.innerHTML = notifs.map(n => `
                <div class="nx-notification-item ${n.read ? '' : 'unread'}">
                    <div class="nx-notification-avatar">
                        <img src="${n.sender_avatar || 'https://i.pravatar.cc/150?u=system'}" class="nx-avatar nx-avatar-md">
                        <div class="nx-notification-icon ${n.type}">
                            <i class="ph-fill ${this.getNotificationIcon(n.type)}"></i>
                        </div>
                    </div>
                    <div class="nx-notification-content">
                        <p class="nx-notification-text">
                            <strong>${n.sender_name || 'System'}</strong> ${n.text}
                        </p>
                        <span class="nx-notification-time">${api.timeAgo(n.timestamp)}</span>
                    </div>
                </div>
            `).join('');

            // Mark notifications as read
            await api.markNotificationsRead();
        } catch (e) {
            console.error(e);
        }
    },

    getNotificationIcon(type) {
        const icons = {
            like: 'ph-heart',
            follow: 'ph-user-plus',
            comment: 'ph-chat-circle',
            mention: 'ph-at',
            tag: 'ph-tag',
            system: 'ph-info'
        };
        return icons[type] || 'ph-bell';
    },

    // ─────────────────────────────────────────────
    //  SAVED COLLECTIONS PAGE
    // ─────────────────────────────────────────────
    async initSavedPage() {
        const container = document.getElementById('saved-collections-container');
        if (!container) return;

        try {
            const collections = await api.getSavedCollections();
            if (collections.length === 0) {
                container.innerHTML = `<div style="text-align:center; padding:60px; color:var(--text-secondary);">No saved posts yet.</div>`;
                return;
            }
            container.innerHTML = collections.map(c => `
                <div class="nx-collection-card" onclick="app.viewCollectionByName('${c.name}')">
                    <img src="${c.cover || 'https://picsum.photos/300/300?random=saved'}" alt="${c.name}">
                    <div class="nx-collection-overlay">
                        <div class="nx-collection-name">
                            <span>📁</span>
                            ${c.name}
                        </div>
                        <span class="nx-collection-count">${c.count} items</span>
                    </div>
                </div>
            `).join('');
        } catch (e) {
            console.error(e);
        }
    },

    async viewCollectionByName(collectionName) {
        try {
            const items = await api.getSavedPosts(collectionName);
            const body = `
                <div style="margin-bottom:15px; display:flex; align-items:center; gap:10px;">
                    <span style="font-size:28px;">📁</span>
                    <div>
                        <h3 style="font-family:var(--font-display); font-size:18px; font-weight:700;">${collectionName}</h3>
                        <span style="font-size:var(--text-xs); color:var(--text-tertiary);">${items.length} saved items</span>
                    </div>
                </div>
                <div class="nx-explore-grid" style="max-height:400px; overflow-y:auto; display:grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
                    ${items.map(saved => `
                        <div class="nx-explore-item" style="cursor:pointer;" onclick="app.viewPostDetail(${saved.post})">
                            <img src="${saved.post_data.image || 'https://picsum.photos/300/300?random=' + saved.id}" style="width:100%; aspect-ratio:1; object-fit:cover; border-radius:var(--radius-md);">
                        </div>
                    `).join('')}
                </div>
            `;
            NexusComponents.openModal(`Collection: ${collectionName}`, body);
        } catch (e) {
            console.error(e);
        }
    },

    // ─────────────────────────────────────────────
    //  SETTINGS PAGE
    // ─────────────────────────────────────────────
    initSettingsPage() {
        const nameInput = document.getElementById('profile-name');
        const bioInput = document.getElementById('profile-bio');
        const webInput = document.getElementById('profile-web');
        const locInput = document.getElementById('profile-loc');
        
        if (nameInput) nameInput.value = this.currentUser.name;
        if (bioInput) bioInput.value = this.currentUser.bio || '';
        if (webInput) webInput.value = this.currentUser.website || '';
        if (locInput) locInput.value = this.currentUser.location || '';
        
        const profileForm = document.querySelector('#profile-settings form');
        if (profileForm) {
            profileForm.onsubmit = async (e) => {
                e.preventDefault();
                try {
                    const updateData = {
                        name: nameInput.value,
                        bio: bioInput.value,
                        website: webInput.value,
                        location: locInput.value
                    };
                    const updated = await api.updateProfile(updateData);
                    this.currentUser = updated;
                    api.storeUser(updated);
                    this.renderSharedLayouts();
                    NexusComponents.showToast('Profile settings updated successfully!', 'success');
                } catch (err) {
                    console.error(err);
                    NexusComponents.showToast('Failed to save settings', 'error');
                }
            };
        }

        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.onclick = async () => {
                await api.logout();
                window.location.href = 'landing.html';
            };
        }
    },

    // ─────────────────────────────────────────────
    //  ADMIN DASHBOARD
    // ─────────────────────────────────────────────
    async initAdminPage() {
        const container = document.getElementById('admin-stats-grid');
        if (!container) return;

        try {
            const stats = await api.getAdminStats();
            const list = [
                { label: 'Total Users', val: stats.totalUsers, icon: 'ph-users', bg: 'rgba(139, 92, 246, 0.15)', col: 'var(--accent-primary)', change: '+12%' },
                { label: 'Active Users', val: stats.activeUsers, icon: 'ph-user-check', bg: 'rgba(6, 182, 212, 0.15)', col: 'var(--accent-secondary)', change: '+5%' },
                { label: 'Platform Posts', val: stats.totalPosts, icon: 'ph-newspaper', bg: 'rgba(16, 185, 129, 0.15)', col: 'var(--status-success)', change: '+18%' },
                { label: 'Reels Created', val: stats.totalReels, icon: 'ph-video-camera', bg: 'rgba(245, 158, 11, 0.15)', col: 'var(--status-warning)', change: '+25%' }
            ];

            container.innerHTML = list.map(item => `
                <div class="nx-stat-card">
                    <div class="nx-stat-card-icon" style="background:${item.bg}; color:${item.col};">
                        <i class="ph ${item.icon}"></i>
                    </div>
                    <div class="nx-stat-card-value">${item.val.toLocaleString()}</div>
                    <div class="nx-stat-card-label">${item.label}</div>
                    <div class="nx-stat-card-change positive">
                        <i class="ph ph-trend-up"></i> ${item.change} vs last month
                    </div>
                </div>
            `).join('');
        } catch (e) {
            console.error(e);
        }
    },

    // ─────────────────────────────────────────────
    //  MARKETPLACE
    // ─────────────────────────────────────────────
    async initMarketplacePage() {
        const container = document.getElementById('marketplace-grid');
        if (!container) return;

        try {
            const items = await api.getMarketplaceItems();
            if (items.length === 0) {
                container.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:var(--text-secondary); padding:40px;">No items listed in marketplace.</div>`;
                return;
            }
            container.innerHTML = items.map(item => `
                <div class="nx-product-card" onclick="app.viewProduct(${item.id})">
                    <div class="nx-product-image">
                        <img src="${item.image || 'https://picsum.photos/400/400?random=' + item.id}" alt="${item.title}">
                    </div>
                    <div class="nx-product-info">
                        <h3 class="nx-product-title">${item.title}</h3>
                        <div class="nx-product-price">${item.price}</div>
                        <div class="nx-product-seller">Sold by @${item.seller_handle} · ${item.condition.replace('_', ' ')}</div>
                    </div>
                </div>
            `).join('');
        } catch (e) {
            console.error(e);
        }
    },

    async viewProduct(id) {
        try {
            const item = await api.getMarketplaceItem(id);
            const body = `
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px;">
                    <img src="${item.image || 'https://picsum.photos/400/400?random=' + item.id}" style="width:100%; border-radius:var(--radius-lg);">
                    <div style="display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <h2 style="font-family:var(--font-display); font-size:22px; font-weight:700; margin-bottom:5px;">${item.title}</h2>
                            <div style="font-size:24px; font-weight:800; color:var(--accent-secondary); margin-bottom:15px;">${item.price}</div>
                            <p style="font-size:var(--text-sm); color:var(--text-secondary); line-height:1.6;">
                                ${item.description || 'High-quality item listed for sale on Nexus Marketplace.'}
                            </p>
                            <div style="font-size:12px; margin-top:15px; color:var(--text-tertiary);">
                                Condition: <strong>${item.condition.replace('_', ' ').toUpperCase()}</strong>
                            </div>
                        </div>
                        <div style="display:flex; gap:10px; margin-top:20px;">
                            <button class="nx-btn nx-btn-primary w-full" onclick="app.startMarketplaceChat(${item.seller})">Chat Seller</button>
                        </div>
                    </div>
                </div>
            `;
            NexusComponents.openModal('Product Details', body);
        } catch (e) {
            console.error(e);
        }
    },

    async startMarketplaceChat(sellerId) {
        NexusComponents.closeModal();
        await this.startProfileChat(sellerId);
    },

    // ─────────────────────────────────────────────
    //  EVENTS PAGE
    // ─────────────────────────────────────────────
    async initEventsPage() {
        const container = document.getElementById('events-container');
        if (!container) return;

        try {
            const events = await api.getEvents();
            if (events.length === 0) {
                container.innerHTML = `<div style="text-align:center; color:var(--text-secondary); padding:40px;">No upcoming events.</div>`;
                return;
            }
            container.innerHTML = events.map(ev => `
                <div class="nx-event-card">
                    <div class="nx-event-image">
                        <img src="${ev.image || 'https://picsum.photos/600/300?random=' + ev.id}" alt="${ev.title}">
                    </div>
                    <div class="nx-event-body">
                        <div class="nx-event-date">
                            <i class="ph ph-calendar"></i>
                            <span>${ev.date} · ${ev.time}</span>
                        </div>
                        <h3 class="nx-event-title">${ev.title}</h3>
                        <div class="nx-event-location">
                            <i class="ph ph-map-pin"></i>
                            <span>${ev.location}</span>
                        </div>
                    </div>
                    <div class="nx-event-footer">
                        <span style="font-size:var(--text-xs); color:var(--text-tertiary);">${ev.attendees_count} attending</span>
                        <button class="nx-btn ${ev.is_attending ? 'nx-btn-secondary' : 'nx-btn-primary'} nx-btn-sm" onclick="app.joinEvent(this, ${ev.id})">
                            ${ev.is_attending ? 'Joined' : 'Join Event'}
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (e) {
            console.error(e);
        }
    },

    async joinEvent(btn, eventId) {
        try {
            const res = await api.toggleEventAttend(eventId);
            if (res.action === 'joined') {
                btn.textContent = 'Joined';
                btn.className = 'nx-btn nx-btn-secondary nx-btn-sm';
                NexusComponents.showToast('You joined the event!', 'success');
            } else {
                btn.textContent = 'Join Event';
                btn.className = 'nx-btn nx-btn-primary nx-btn-sm';
                NexusComponents.showToast('You left the event.', 'info');
            }
            this.initEventsPage(); // Refresh event grid list
        } catch (e) {
            console.error(e);
        }
    },

    // ─────────────────────────────────────────────
    //  PROFILE TABS RENDER CONTENT
    // ─────────────────────────────────────────────
    async loadProfileTabContent(tabId, profileUser) {
        const container = document.getElementById('feed-container');
        if (!container) return;

        if (tabId === 'reels') {
            try {
                const apiReels = await api.getReels();
                const userReels = apiReels.filter(r => r.user === profileUser.id);
                if (userReels.length === 0) {
                    container.innerHTML = `
                        <div style="padding:60px 24px; text-align:center; color:var(--text-secondary);">
                            <i class="ph ph-video-camera" style="font-size:48px; display:block; margin-bottom:12px; opacity:0.3;"></i>
                            No reels yet.
                        </div>`;
                } else {
                    container.innerHTML = `<div class="nx-profile-reels-grid" style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px;">${userReels.map(r => `
                        <div class="nx-profile-reel-card" onclick="app.showReelComments(${r.id})" style="cursor:pointer; position:relative; aspect-ratio:9/16; overflow:hidden; border-radius:var(--radius-md);">
                            <img src="${r.thumbnail || 'https://picsum.photos/300/500?random=' + r.id}" style="width:100%; height:100%; object-fit:cover;">
                            <div class="nx-profile-reel-overlay" style="position:absolute; bottom:10px; left:10px; color:white; z-index:5;">
                                <span><i class="ph-fill ph-play"></i> ${r.views}</span>
                            </div>
                        </div>
                    `).join('')}</div>`;
                }
            } catch (e) {
                console.error(e);
            }
        } else if (tabId === 'saved') {
            try {
                const saved = await api.getSavedPosts();
                if (saved.length === 0) {
                    container.innerHTML = `
                        <div style="padding:60px 24px; text-align:center; color:var(--text-secondary);">
                            <i class="ph ph-bookmark-simple" style="font-size:48px; display:block; margin-bottom:12px; opacity:0.3;"></i>
                            No saved posts.
                        </div>`;
                    return;
                }
                container.innerHTML = `<div class="nx-explore-grid" style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px;">${saved.map(s => `
                    <div class="nx-explore-item" onclick="app.viewPostDetail(${s.post})" style="cursor:pointer; aspect-ratio:1; overflow:hidden; border-radius:var(--radius-md);">
                        <img src="${s.post_data.image || 'https://picsum.photos/300/300?random=' + s.id}" style="width:100%; height:100%; object-fit:cover;">
                    </div>
                `).join('')}</div>`;
            } catch (e) {
                console.error(e);
            }
        } else if (tabId === 'about') {
            container.innerHTML = `
                <div class="nx-profile-about-card" style="padding: 20px; background:var(--surface-1); border-radius:var(--radius-lg);">
                    <h3 style="font-family:var(--font-display); font-size:18px; font-weight:700; margin-bottom:20px;">About ${profileUser.name}</h3>
                    <div class="nx-about-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:15px;">
                        <div class="nx-about-item"><i class="ph ph-briefcase"></i> <strong>Occupation:</strong> <span>${profileUser.occupation || 'Not specified'}</span></div>
                        <div class="nx-about-item"><i class="ph ph-graduation-cap"></i> <strong>Education:</strong> <span>${profileUser.education || 'Not specified'}</span></div>
                        <div class="nx-about-item"><i class="ph ph-map-pin"></i> <strong>Location:</strong> <span>${profileUser.location || 'Not specified'}</span></div>
                        <div class="nx-about-item"><i class="ph ph-link"></i> <strong>Website:</strong> <span>${profileUser.website || 'Not specified'}</span></div>
                    </div>
                </div>
            `;
        }
    },

    // ─────────────────────────────────────────────
    //  INTERACTIVE ACTIONS & LIGHTBOX
    // ─────────────────────────────────────────────
    async handleToggleLike(btn, postId) {
        try {
            const res = await api.toggleLike(postId);
            const countSpan = document.getElementById(`post-likes-count-${postId}`);
            if (countSpan) {
                countSpan.textContent = `${res.likes_count} likes`;
            }
            const icon = btn.querySelector('i');
            if (res.action === 'liked') {
                btn.classList.add('liked');
                if (icon) icon.className = 'ph-fill ph-heart';
            } else {
                btn.classList.remove('liked');
                if (icon) icon.className = 'ph ph-heart';
            }
        } catch (e) {
            console.error(e);
        }
    },

    async handleToggleSave(btn, postId) {
        try {
            const savedList = await api.getSavedPosts();
            const existing = savedList.find(s => s.post === postId);
            if (existing) {
                await api.unsavePost(existing.id);
                btn.classList.remove('saved');
                const icon = btn.querySelector('i');
                if (icon) icon.className = 'ph ph-bookmark-simple';
                NexusComponents.showToast('Unsaved post', 'info');
            } else {
                await api.savePost(postId);
                btn.classList.add('saved');
                const icon = btn.querySelector('i');
                if (icon) icon.className = 'ph-fill ph-bookmark-simple';
                NexusComponents.showToast('Saved to Collections', 'success');
            }
        } catch (e) {
            console.error(e);
        }
    },

    // Live polling simulation for messages/notifs
    startLivePolls() {
        setInterval(async () => {
            if (this.activeConversationId) {
                await this.renderChatMessages();
            }
            try {
                const countRes = await api.getNotificationsCount();
                const badge = document.getElementById('notification-badge');
                if (badge) {
                    if (countRes.unread_count > 0) {
                        badge.style.display = 'block';
                        badge.textContent = countRes.unread_count;
                    } else {
                        badge.style.display = 'none';
                    }
                }
            } catch {}
        }, 8000);
    },

    skeletonHTML(count = 3) {
        return Array.from({ length: count }).map(() => `
            <div class="nx-post" style="opacity:0.6;">
                <div class="nx-post-header" style="align-items:center;">
                    <div class="nx-skeleton nx-skeleton-circle" style="width:44px; height:44px;"></div>
                    <div style="flex:1; display:flex; flex-direction:column; gap:6px;">
                        <div class="nx-skeleton nx-skeleton-text" style="width:120px; height:12px;"></div>
                        <div class="nx-skeleton nx-skeleton-text" style="width:80px; height:10px;"></div>
                    </div>
                </div>
                <div class="nx-skeleton nx-skeleton-text" style="width:100%; height:14px; margin-top:10px;"></div>
                <div class="nx-skeleton nx-skeleton-text" style="width:80%; height:14px;"></div>
            </div>
        `).join('');
    },

    showPostInLightbox(imagesStr, index) {
        this.lightboxImages = imagesStr.split(',');
        this.lightboxIndex = index;
        
        let overlay = document.getElementById('nx-lightbox-overlay');
        if (!overlay) {
            const container = document.createElement('div');
            container.innerHTML = NexusComponents.renderLightbox();
            overlay = container.firstElementChild;
            document.body.appendChild(overlay);
        }
        
        overlay.classList.add('active');
        this.updateLightboxImage();
        document.body.style.overflow = 'hidden';
    },

    updateLightboxImage() {
        const img = document.getElementById('nx-lightbox-image');
        if (img) {
            img.src = this.lightboxImages[this.lightboxIndex];
        }
    },

    closeLightbox() {
        const overlay = document.getElementById('nx-lightbox-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    },

    prevLightbox() {
        this.lightboxIndex = (this.lightboxIndex - 1 + this.lightboxImages.length) % this.lightboxImages.length;
        this.updateLightboxImage();
    },

    nextLightbox() {
        this.lightboxIndex = (this.lightboxIndex + 1) % this.lightboxImages.length;
        this.updateLightboxImage();
    }
};

// Start application
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
