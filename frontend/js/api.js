/* ═══════════════════════════════════════════════════════════════
   NEXUS API CLIENT — Full Django REST Backend Integration
   ═══════════════════════════════════════════════════════════════ */

const API_BASE = 'http://127.0.0.1:8000/api';

const api = {
    // ─── Token Management ───────────────────────────────────────────
    getToken() {
        return localStorage.getItem('nexus_access_token');
    },

    setTokens(access, refresh) {
        localStorage.setItem('nexus_access_token', access);
        localStorage.setItem('nexus_refresh_token', refresh);
    },

    clearTokens() {
        localStorage.removeItem('nexus_access_token');
        localStorage.removeItem('nexus_refresh_token');
        localStorage.removeItem('nexus_user');
    },

    getStoredUser() {
        try {
            const u = localStorage.getItem('nexus_user');
            return u ? JSON.parse(u) : null;
        } catch {
            return null;
        }
    },

    storeUser(user) {
        localStorage.setItem('nexus_user', JSON.stringify(user));
    },

    isLoggedIn() {
        return !!this.getToken();
    },

    // ─── HTTP Helper ───────────────────────────────────────────────
    async request(method, endpoint, body = null, authRequired = false) {
        const headers = { 'Content-Type': 'application/json' };
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        } else if (authRequired) {
            throw new Error('Authentication required. Please log in.');
        }

        const config = { method, headers };
        if (body && method !== 'GET') {
            config.body = JSON.stringify(body);
        }

        let res = await fetch(`${API_BASE}${endpoint}`, config);

        // Auto-refresh token on 401
        if (res.status === 401) {
            const refreshed = await this.refreshToken();
            if (refreshed) {
                headers['Authorization'] = `Bearer ${this.getToken()}`;
                res = await fetch(`${API_BASE}${endpoint}`, { method, headers, body: config.body });
            } else {
                this.clearTokens();
                window.location.href = 'login.html';
                throw new Error('Session expired. Please log in again.');
            }
        }

        if (!res.ok) {
            let errData;
            try { errData = await res.json(); } catch { errData = { error: res.statusText }; }
            throw errData;
        }

        // Handle empty response (204 DELETE etc.)
        const text = await res.text();
        return text ? JSON.parse(text) : {};
    },

    async get(endpoint, params = {}) {
        const query = Object.keys(params).length
            ? '?' + new URLSearchParams(params).toString()
            : '';
        return this.request('GET', endpoint + query);
    },

    async post(endpoint, body, authRequired = true) {
        return this.request('POST', endpoint, body, authRequired);
    },

    async patch(endpoint, body) {
        return this.request('PATCH', endpoint, body, true);
    },

    async del(endpoint) {
        return this.request('DELETE', endpoint, null, true);
    },

    async refreshToken() {
        const refresh = localStorage.getItem('nexus_refresh_token');
        if (!refresh) return false;
        try {
            const res = await fetch(`${API_BASE}/auth/token/refresh/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh })
            });
            if (res.ok) {
                const data = await res.json();
                localStorage.setItem('nexus_access_token', data.access);
                return true;
            }
        } catch {}
        return false;
    },

    // ─── Auth ──────────────────────────────────────────────────────
    async register(data) {
        const result = await this.post('/auth/register/', data, false);
        if (result.tokens) {
            this.setTokens(result.tokens.access, result.tokens.refresh);
            this.storeUser(result.user);
        }
        return result;
    },

    async login(username, password) {
        const result = await this.post('/auth/login/', { username, password }, false);
        if (result.tokens) {
            this.setTokens(result.tokens.access, result.tokens.refresh);
            this.storeUser(result.user);
        }
        return result;
    },

    async logout() {
        const refresh = localStorage.getItem('nexus_refresh_token');
        try { await this.post('/auth/logout/', { refresh }); } catch {}
        this.clearTokens();
    },

    async checkUsername(handle) {
        return this.get(`/auth/check-username/${handle}/`);
    },

    // ─── Current User ──────────────────────────────────────────────
    async getCurrentUser() {
        if (!this.isLoggedIn()) throw new Error('Not logged in');
        return this.get('/me/');
    },

    async updateProfile(data) {
        return this.patch('/me/update/', data);
    },

    // ─── Feed & Posts ──────────────────────────────────────────────
    async getFeed() {
        return this.get('/feed/');
    },

    async createPost(content, image = '') {
        return this.post('/posts/', { content, image });
    },

    async deletePost(postId) {
        return this.del(`/posts/${postId}/delete/`);
    },

    async toggleLike(postId) {
        return this.post(`/posts/${postId}/like/`, {});
    },

    async getComments(postId) {
        return this.get(`/posts/${postId}/comments/`);
    },

    async createComment(postId, content) {
        return this.post(`/posts/${postId}/comments/`, { content });
    },

    // ─── Explore & Search ──────────────────────────────────────────
    async getExplorePosts() {
        return this.get('/explore/');
    },

    async searchUsers(q) {
        return this.get('/search/users/', { q });
    },

    async searchPosts(q) {
        return this.get('/search/posts/', { q });
    },

    // ─── Profiles ──────────────────────────────────────────────────
    async getUserProfile(handle) {
        return this.get(`/users/${handle}/`);
    },

    async toggleFollow(handle) {
        return this.post(`/users/${handle}/follow/`, {});
    },

    // ─── Stories ───────────────────────────────────────────────────
    async getStories() {
        return this.get('/stories/');
    },

    async createStory(image, caption = '') {
        return this.post('/stories/create/', { image, caption });
    },

    async viewStory(storyId) {
        return this.post(`/stories/${storyId}/view/`, {});
    },

    // ─── Reels ─────────────────────────────────────────────────────
    async getReels() {
        return this.get('/reels/');
    },

    async createReel(data) {
        return this.post('/reels/create/', data);
    },

    async toggleReelLike(reelId) {
        return this.post(`/reels/${reelId}/like/`, {});
    },

    // ─── Notifications ─────────────────────────────────────────────
    async getNotifications() {
        return this.get('/notifications/');
    },

    async getNotificationsCount() {
        return this.get('/notifications/count/');
    },

    async markNotificationsRead(id = null) {
        const body = id ? { id } : {};
        return this.post('/notifications/read/', body);
    },

    // ─── Messages ──────────────────────────────────────────────────
    async getConversations() {
        return this.get('/conversations/');
    },

    async startConversation(targetUserId, text = '') {
        return this.post('/conversations/start/', { target_user_id: targetUserId, text });
    },

    async getMessages(convId) {
        return this.get(`/conversations/${convId}/messages/`);
    },

    async sendMessage(convId, text) {
        return this.post(`/conversations/${convId}/messages/`, { text });
    },

    // ─── Marketplace ───────────────────────────────────────────────
    async getMarketplaceItems(category = '') {
        const params = category ? { category } : {};
        return this.get('/marketplace/', params);
    },

    async createMarketplaceItem(data) {
        return this.post('/marketplace/create/', data);
    },

    async getMarketplaceItem(id) {
        return this.get(`/marketplace/${id}/`);
    },

    async deleteMarketplaceItem(id) {
        return this.del(`/marketplace/${id}/`);
    },

    // ─── Events ────────────────────────────────────────────────────
    async getEvents() {
        return this.get('/events/');
    },

    async createEvent(data) {
        return this.post('/events/create/', data);
    },

    async toggleEventAttend(eventId) {
        return this.post(`/events/${eventId}/attend/`, {});
    },

    // ─── Saved Posts ───────────────────────────────────────────────
    async getSavedPosts(collection = '') {
        const params = collection ? { collection } : {};
        return this.get('/saved/', params);
    },

    async getSavedCollections() {
        return this.get('/saved/collections/');
    },

    async savePost(postId, collectionName = 'General') {
        return this.post('/saved/save/', { post_id: postId, collection_name: collectionName });
    },

    async unsavePost(savedId) {
        return this.del(`/saved/${savedId}/`);
    },

    // ─── Admin ─────────────────────────────────────────────────────
    async getAdminStats() {
        return this.get('/admin-stats/');
    },

    // ─── Helpers ───────────────────────────────────────────────────
    timeAgo(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.round((now - date) / 1000);
        const minutes = Math.round(seconds / 60);
        const hours = Math.round(minutes / 60);
        const days = Math.round(hours / 24);
        const weeks = Math.round(days / 7);
        const months = Math.round(days / 30);

        if (seconds < 60) return 'Just now';
        if (minutes < 60) return `${minutes}m`;
        if (hours < 24) return `${hours}h`;
        if (days < 7) return `${days}d`;
        if (weeks < 5) return `${weeks}w`;
        return `${months}mo`;
    },

    formatNumber(num) {
        if (!num) return '0';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    }
};
