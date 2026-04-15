// Initialize catalog and recommendation engine
const catalog = new CatalogManager();
const engine = new RecommendationEngine(catalog);

// Store users in memory
const users = new Map();
engine.setUserSource(() => Array.from(users.values()));

let toastTimer = null;

const CATEGORY_CONFIG = [
    { name: 'Action', tags: ['adrenaline', 'combat', 'hero', 'mission', 'stunts', 'battle'] },
    { name: 'Sci-Fi', tags: ['future', 'space', 'ai', 'cyberpunk', 'time-travel', 'aliens'] },
    { name: 'Drama', tags: ['emotional', 'character', 'relationships', 'life', 'conflict', 'growth'] },
    { name: 'Crime', tags: ['investigation', 'mafia', 'heist', 'law', 'detective', 'underworld'] },
    { name: 'Thriller', tags: ['mystery', 'suspense', 'twist', 'danger', 'psychological', 'chase'] },
    { name: 'Animation', tags: ['family', 'adventure', 'fantasy', 'heartwarming', 'coming-of-age', 'music'] },
    { name: 'Romance', tags: ['love', 'connection', 'heartbreak', 'journey', 'chemistry', 'hope'] },
    { name: 'Comedy', tags: ['funny', 'satire', 'quirky', 'light', 'banter', 'misadventure'] },
    { name: 'Adventure', tags: ['quest', 'exploration', 'treasure', 'wild', 'survival', 'expedition'] },
    { name: 'Fantasy', tags: ['magic', 'myth', 'kingdom', 'destiny', 'legend', 'mystic'] }
];

const TITLE_PREFIXES = [
    'Silent', 'Crimson', 'Neon', 'Broken', 'Hidden', 'Golden', 'Midnight', 'Electric', 'Fallen', 'Rising',
    'Frozen', 'Iron', 'Velvet', 'Lost', 'Burning', 'Last', 'Parallel', 'Shattered', 'Eternal', 'Scarlet'
];

const TITLE_NOUNS = [
    'Protocol', 'Horizon', 'Echo', 'Empire', 'Signal', 'Mirage', 'Labyrinth', 'Orbit', 'Chronicle', 'Frontier',
    'Legacy', 'Rift', 'Voyage', 'Catalyst', 'Conspiracy', 'Odyssey', 'Equation', 'Storm', 'Paradox', 'Alliance'
];

const DIRECTORS = [
    'Christopher Nolan', 'Denis Villeneuve', 'Greta Gerwig', 'Jordan Peele', 'Ridley Scott',
    'Patty Jenkins', 'Bong Joon-ho', 'Sofia Coppola', 'David Fincher', 'Chloe Zhao',
    'Damien Chazelle', 'James Mangold', 'Quentin Tarantino', 'Ava DuVernay', 'Martin Scorsese'
];

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (!toast) {
        return;
    }

    toast.textContent = message;
    toast.className = 'toast show';

    if (type === 'error') {
        toast.style.background = 'rgba(180, 35, 24, 0.95)';
    } else if (type === 'success') {
        toast.style.background = 'rgba(43, 147, 72, 0.95)';
    } else {
        toast.style.background = 'rgba(20, 33, 61, 0.95)';
    }

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2200);
}

function refreshViews() {
    displayUsers();
    updateUserSelects();
    updateItemIdSuggestions();
    updateStats();
    updateAnalytics();
}

function pickDifficulty(category, rating) {
    if (['Animation', 'Romance', 'Comedy'].includes(category)) {
        return rating >= 8.2 ? 'Intermediate' : 'Beginner';
    }
    if (['Sci-Fi', 'Thriller', 'Crime', 'Fantasy'].includes(category)) {
        return rating >= 8.6 ? 'Advanced' : 'Intermediate';
    }
    return rating >= 8.9 ? 'Advanced' : 'Intermediate';
}

function buildSyntheticMovieRecords(count = 320) {
    const records = [];

    for (let i = 1; i <= count; i++) {
        const category = CATEGORY_CONFIG[(i - 1) % CATEGORY_CONFIG.length];
        const prefix = TITLE_PREFIXES[(i - 1) % TITLE_PREFIXES.length];
        const noun = TITLE_NOUNS[Math.floor((i - 1) / TITLE_PREFIXES.length) % TITLE_NOUNS.length];
        const title = `${prefix} ${noun}`;

        const rating = Number((6.4 + (((i * 17) % 33) / 10)).toFixed(1));
        const popularityScore = 55 + ((i * 19) % 45);
        const releaseYear = 1985 + ((i * 3) % 41);
        const duration = 88 + ((i * 11) % 95);
        const director = DIRECTORS[(i * 7) % DIRECTORS.length];

        const tags = [
            category.tags[(i + 0) % category.tags.length],
            category.tags[(i + 2) % category.tags.length],
            category.tags[(i + 4) % category.tags.length]
        ];

        records.push({
            itemId: `M${String(i).padStart(3, '0')}`,
            title,
            category: category.name,
            tags,
            rating,
            popularityScore,
            difficultyLevel: pickDifficulty(category.name, rating),
            type: 'movie',
            duration,
            releaseYear,
            director
        });
    }

    return records;
}

function buildSupplementalRecords() {
    return [
        { itemId: 'C101', title: 'JavaScript Fundamentals', category: 'Programming', tags: ['javascript', 'web', 'basics'], rating: 8.4, popularityScore: 86, difficultyLevel: 'Beginner', type: 'course', durationHours: 12, provider: 'CodeLab' },
        { itemId: 'C102', title: 'Machine Learning Intro', category: 'AI', tags: ['ml', 'python', 'data'], rating: 8.7, popularityScore: 84, difficultyLevel: 'Intermediate', type: 'course', durationHours: 18, provider: 'DataCampus' },
        { itemId: 'C103', title: 'Advanced System Design', category: 'Software', tags: ['architecture', 'scalability', 'backend'], rating: 9.1, popularityScore: 78, difficultyLevel: 'Advanced', type: 'course', durationHours: 22, provider: 'TechGuild' },
        { itemId: 'P901', title: 'Noise Cancelling Headphones', category: 'Electronics', tags: ['audio', 'music', 'travel'], rating: 8.2, popularityScore: 89, difficultyLevel: 'Beginner', type: 'product', brand: 'AcoustiMax' },
        { itemId: 'P902', title: 'Mechanical Keyboard', category: 'Electronics', tags: ['gaming', 'typing', 'rgb'], rating: 8.5, popularityScore: 83, difficultyLevel: 'Beginner', type: 'product', brand: 'TypeForge' },
        { itemId: 'P903', title: 'Mirrorless Camera', category: 'Electronics', tags: ['camera', 'travel', 'creator'], rating: 8.6, popularityScore: 80, difficultyLevel: 'Intermediate', type: 'product', brand: 'OptiShot' }
    ];
}

function loadDefaultCatalog() {
    try {
        const records = [
            ...buildSyntheticMovieRecords(320),
            ...buildSupplementalRecords()
        ];

        const result = catalog.importFromRecords(records, true);
        refreshViews();

        const moviesLoaded = records.filter(record => record.type === 'movie').length;
        showToast(`Catalog ready: ${moviesLoaded} movies loaded`, 'success');
        return result;
    } catch (error) {
        showToast(`Catalog initialization failed: ${error.message}`, 'error');
        return null;
    }
}

function applyRecommendationPreset(type) {
    const presets = {
        balanced: {
            recMinRating: 7.5,
            recDifficulty: 'any',
            recFreshnessWeight: 0.3,
            recPopularityWeight: 0.4,
            recPersonalization: 0.65,
            recNoveltyWeight: 0.2
        },
        explore: {
            recMinRating: 6.8,
            recDifficulty: 'any',
            recFreshnessWeight: 0.55,
            recPopularityWeight: 0.25,
            recPersonalization: 0.5,
            recNoveltyWeight: 0.45
        },
        precision: {
            recMinRating: 8.0,
            recDifficulty: 'intermediate',
            recFreshnessWeight: 0.2,
            recPopularityWeight: 0.55,
            recPersonalization: 0.85,
            recNoveltyWeight: 0.1
        }
    };

    const preset = presets[type];
    if (!preset) {
        return;
    }

    Object.entries(preset).forEach(([id, value]) => {
        const el = document.getElementById(id);
        if (el) {
            el.value = String(value);
        }
    });

    showToast(`${type.charAt(0).toUpperCase() + type.slice(1)} preset applied`, 'info');
}

function createUser() {
    const userId = document.getElementById('userId').value.trim();
    const userName = document.getElementById('userName').value.trim();

    if (!userId || !userName) {
        showToast('Please fill user ID and name', 'error');
        return;
    }

    if (users.has(userId)) {
        showToast('User ID already exists', 'error');
        return;
    }

    const user = new User(userId, userName);
    users.set(userId, user);

    document.getElementById('userId').value = '';
    document.getElementById('userName').value = '';

    refreshViews();
    showToast(`User ${userName} created`, 'success');
}

function addPreference() {
    const userId = document.getElementById('userSelect').value;
    const preferenceInput = document.getElementById('preference');
    const preference = preferenceInput.value.trim();

    if (!userId) {
        showToast('Select a user first', 'error');
        return;
    }

    if (!preference) {
        showToast('Enter a preference', 'error');
        return;
    }

    const user = users.get(userId);
    if (!user) {
        showToast('User not found', 'error');
        return;
    }

    try {
        user.addPreference(preference);
        preferenceInput.value = '';

        refreshViews();
        showToast(`Preference '${preference}' added`, 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function getRecommendationOptions() {
    const minRating = Number(document.getElementById('recMinRating').value || 0);
    const preferredDifficulty = String(document.getElementById('recDifficulty').value || 'any').toLowerCase();
    const freshnessWeight = Number(document.getElementById('recFreshnessWeight').value || 0.3);
    const popularityWeight = Number(document.getElementById('recPopularityWeight').value || 0.4);
    const personalizationWeight = Number(document.getElementById('recPersonalization').value || 0.65);
    const noveltyWeight = Number(document.getElementById('recNoveltyWeight').value || 0.2);

    return {
        minRating: Math.max(0, Math.min(10, minRating)),
        preferredDifficulty,
        freshnessWeight: Math.max(0, Math.min(1, freshnessWeight)),
        popularityWeight: Math.max(0, Math.min(1, popularityWeight)),
        personalizationWeight: Math.max(0, Math.min(1, personalizationWeight)),
        noveltyWeight: Math.max(0, Math.min(1, noveltyWeight))
    };
}

function getRecommendations() {
    const userId = document.getElementById('recUserSelect').value;
    const count = parseInt(document.getElementById('recCount').value, 10);

    if (!userId) {
        showToast('Please select a user', 'error');
        return;
    }

    const user = users.get(userId);
    if (!user) {
        showToast('User not found', 'error');
        return;
    }

    const safeCount = Number.isInteger(count) ? Math.max(1, Math.min(20, count)) : 5;

    try {
        const options = getRecommendationOptions();
        const result = engine.requestRecommendations(user, safeCount, options);
        displayRecommendations(result);
        updateAnalytics();
        if (!result.message) {
            showToast(`Generated ${result.recommendations.length} recommendations`, 'success');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function rateMovie() {
    const userId = document.getElementById('rateUserSelect').value;
    const itemId = document.getElementById('movieId').value.trim().toUpperCase();
    const rating = parseInt(document.getElementById('rating').value, 10);

    if (!userId) {
        showToast('Select a user before rating', 'error');
        return;
    }

    if (!itemId) {
        showToast('Enter an Item ID', 'error');
        return;
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        showToast('Rating should be an integer from 1 to 5', 'error');
        return;
    }

    const user = users.get(userId);
    const item = catalog.getItem(itemId);

    if (!user) {
        showToast('User not found', 'error');
        return;
    }

    if (!item) {
        showToast('Item ID not found in catalog', 'error');
        return;
    }

    try {
        const options = getRecommendationOptions();
        engine.trackInteraction(user, itemId, 'rate');
        user.addRating(itemId, rating);
        engine.registerExplicitRating(user, itemId, rating, options);

        document.getElementById('movieId').value = '';
        document.getElementById('rating').value = '';

        refreshViews();
        showToast(`${item.getTitle()} rated ${rating}/5`, 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function undoLastAction() {
    const result = engine.undoLastInteraction();
    showToast(result.message, result.success ? 'success' : 'error');
    updateStats();
    updateAnalytics();
}

function updateUserSelects() {
    const selects = ['userSelect', 'recUserSelect', 'rateUserSelect'];

    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) {
            return;
        }

        select.innerHTML = '';

        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = 'Select User';
        select.appendChild(defaultOption);

        users.forEach((user, id) => {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = `${user.getName()} (${id})`;
            select.appendChild(option);
        });
    });
}

function updateItemIdSuggestions() {
    const list = document.getElementById('itemIds');
    if (!list) {
        return;
    }

    list.innerHTML = '';
    catalog.getAllItems().slice(0, 500).forEach(item => {
        const option = document.createElement('option');
        option.value = item.getItemId();
        option.label = item.getTitle();
        list.appendChild(option);
    });
}

function displayUsers() {
    const userList = document.getElementById('userList');

    if (users.size === 0) {
        userList.innerHTML = '<p class="hint">No users registered yet.</p>';
        return;
    }

    userList.innerHTML = '<h3>Registered Users</h3>';

    users.forEach(user => {
        const profile = user.getProfileSummary();
        userList.innerHTML += `
            <div class="movie-card">
                <p><strong>${profile.name}</strong> <span class="meta">(${profile.userId})</span></p>
                <p>Preferences: ${profile.preferences.length > 0 ? profile.preferences.join(', ') : 'None'}</p>
                <p>Activity: ${profile.activityScore} | Interactions: ${profile.totalInteractions} | Ratings: ${profile.totalRatings}</p>
            </div>
        `;
    });
}

function getItemMetaLine(item) {
    const meta = [item.getItemId(), item.getCategory()];

    if (typeof item.getReleaseYear === 'function') {
        meta.push(item.getReleaseYear());
    }
    if (typeof item.getDirector === 'function') {
        meta.push(item.getDirector());
    }
    if (typeof item.getProvider === 'function') {
        meta.push(item.getProvider());
    }
    if (typeof item.getBrand === 'function') {
        meta.push(item.getBrand());
    }

    return meta.filter(Boolean).join(' | ');
}

function buildScoreExplanation(breakdown, modelWeights) {
    const factors = [
        { key: 'content', label: 'Matches your interests' },
        { key: 'collaborative', label: 'People like you enjoyed it' },
        { key: 'quality', label: 'Good overall ratings' },
        { key: 'diversity', label: 'Adds some variety' },
        { key: 'freshness', label: 'Newer movie boost' },
        { key: 'difficultyFit', label: 'Fits your chosen level' },
        { key: 'novelty', label: 'Helps you discover something new' }
    ];

    const weightedParts = factors.map(factor => {
        const score = Number(breakdown[factor.key] || 0);
        const weight = Number(modelWeights[factor.key] || 0);
        const weighted = score * weight;
        return { ...factor, score, weight, weighted };
    });

    const totalWeighted = weightedParts.reduce((sum, factor) => sum + factor.weighted, 0) || 1;

    const topThree = weightedParts
        .map(factor => ({
            ...factor,
            contribution: (factor.weighted / totalWeighted) * 100
        }))
        .sort((a, b) => b.contribution - a.contribution)
        .slice(0, 3);
    
    const primary = topThree[0];
    const secondary = topThree.slice(1).map(factor => factor.label).join(', ');
    const confidenceScore = ((Number(breakdown.content || 0) * 0.4) + (Number(breakdown.quality || 0) * 0.35) + (Number(breakdown.collaborative || 0) * 0.25)) / 100;
    const confidence = confidenceScore >= 0.7 ? 'High' : confidenceScore >= 0.45 ? 'Medium' : 'Low';

    return `
        <div class="why-row"><strong>Main reason:</strong> ${primary ? primary.label : 'Good overall match for your profile'}.</div>
        <div class="why-row"><strong>Also helped:</strong> ${secondary || 'General profile fit and movie quality'}.</div>
        <div class="why-row"><strong>How we checked this:</strong> we looked at your interests and past ratings, compared with similar users, then prioritized good-rated movies while keeping some variety.</div>
        <div class="why-row"><strong>Confidence:</strong> ${confidence}</div>
    `;
}

function displayRecommendations(result) {
    const container = document.getElementById('recommendations');

    if (result.message) {
        const messageType = result.recommendations && result.recommendations.length > 0 ? 'success' : '';
        container.innerHTML = `<div class="message ${messageType}"><p>${result.message}</p></div>`;
    } else {
        container.innerHTML = '';
    }

    if (!result.recommendations || result.recommendations.length === 0) {
        container.innerHTML += '<p class="hint">No recommendations available.</p>';
        return;
    }

    container.innerHTML += `<h3>Top Picks (${result.recommendations.length} of ${result.totalAvailable} available)</h3>`;

    result.recommendations.forEach((rec, index) => {
        const item = rec.item;
        const reasons = Array.isArray(rec.reasons) && rec.reasons.length > 0
            ? rec.reasons.map(reason => `<span class="pill">${reason}</span>`).join('')
            : '<span class="pill">General match</span>';

        const breakdown = rec.breakdown || {};
        const modelWeights = rec.modelWeights || {};
        const difficulty = typeof item.getDifficultyLevel === 'function' ? item.getDifficultyLevel() : null;
        const explanation = buildScoreExplanation(breakdown, modelWeights);

        container.innerHTML += `
            <div class="movie-card">
                <h3>${index + 1}. ${item.getTitle()}</h3>
                <p class="meta">${getItemMetaLine(item)}</p>
                <p>Tags: ${item.getTags().join(', ') || 'None'}</p>
                <p>Item Quality: ${item.getRating()}/10 rating, ${item.getPopularityScore()} popularity${difficulty ? `, Difficulty: ${difficulty}` : ''}</p>
                <p class="score">Hybrid Score: ${rec.score}</p>
                <div class="breakdown">
                    <span class="pill">Content: ${Math.round(breakdown.content || 0)}</span>
                    <span class="pill">Collaborative: ${Math.round(breakdown.collaborative || 0)}</span>
                    <span class="pill">Quality: ${Math.round(breakdown.quality || 0)}</span>
                    <span class="pill">Diversity: ${Math.round(breakdown.diversity || 0)}</span>
                    <span class="pill">Freshness: ${Math.round(breakdown.freshness || 0)}</span>
                    <span class="pill">Difficulty Fit: ${Math.round(breakdown.difficultyFit || 0)}</span>
                    <span class="pill">Novelty: ${Math.round(breakdown.novelty || 0)}</span>
                </div>
                <div class="breakdown">${reasons}</div>
                <details class="why-box">
                    <summary>Why this pick? (Simple view)</summary>
                    <div class="why-grid">
                        ${explanation}
                    </div>
                </details>
            </div>
        `;
    });
}

function updateStats() {
    const stats = document.getElementById('stats');
    const catalogStats = catalog.getStatistics();
    const totalMovies = catalog.getAllItems().filter(item =>
        typeof item.getReleaseYear === 'function' && Number(item.getReleaseYear()) > 0
    ).length;

    stats.innerHTML = `
        <div class="movie-card">
            <p><strong>Total Items:</strong> ${catalog.getItemCount()}</p>
            <p><strong>Total Movies:</strong> ${totalMovies}</p>
            <p><strong>Registered Users:</strong> ${users.size}</p>
            <p><strong>Recommendation Queue:</strong> ${engine.getQueueSize()}</p>
            <p><strong>Undo Stack:</strong> ${engine.getStackStatus().size} interactions</p>
            <p><strong>Average Rating:</strong> ${catalogStats.averageRating}/10</p>
            <p><strong>Average Popularity:</strong> ${catalogStats.averagePopularity}</p>
        </div>
    `;
}

function updateAnalytics() {
    const analyticsEl = document.getElementById('analytics');
    if (!analyticsEl) {
        return;
    }

    const analytics = engine.getAnalyticsSnapshot();
    analyticsEl.innerHTML = `
        <div class="movie-card">
            <p><strong>Total Recommendation Requests:</strong> ${analytics.totalRequests}</p>
            <p><strong>Recommendations Served:</strong> ${analytics.totalRecommendationsServed}</p>
            <p><strong>Average Served Score:</strong> ${analytics.avgScoreServed}</p>
            <p><strong>Rating Feedback Events:</strong> ${analytics.ratingEvents}</p>
            <p><strong>Rolling Prediction Error:</strong> ${analytics.rollingPredictionError}</p>
            <p><strong>Catalog Coverage by Recommendations:</strong> ${analytics.coverageRatio}%</p>
            <p><strong>Users with Personalized Models:</strong> ${analytics.personalizedUsers}</p>
        </div>
    `;
}

function setupQuickCategories() {
    const quick = document.getElementById('quickCategories');
    const preferenceInput = document.getElementById('preference');

    if (!quick || !preferenceInput) {
        return;
    }

    quick.addEventListener('click', event => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) {
            return;
        }

        const category = target.dataset.category;
        if (!category) {
            return;
        }

        preferenceInput.value = category;
        preferenceInput.focus();
    });
}

window.onload = function() {
    try {
        loadDefaultCatalog();
        setupQuickCategories();
        applyRecommendationPreset('balanced');
        showToast('System initialized with 300+ movie catalog', 'success');
    } catch (error) {
        showToast('Initialization failed. Check console logs.', 'error');
        console.error('Initialization error:', error);
    }
};
