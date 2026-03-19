// ===== ТОКЕН GITHUB (не рекомендується жорстко кодувати, але для прикладу залишено) =====
const GITHUB_TOKEN = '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'; // краще використовувати змінні середовища

// ===== РОБОТА З COOKIE =====
function setCookie(name, value, days = 365) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    document.cookie = `${name}=${value}; expires=${date.toUTCString()}; path=/`;
}

function getCookie(name) {
    const cookies = document.cookie.split('; ');
    for (let cookie of cookies) {
        const [key, val] = cookie.split('=');
        if (key === name) return val;
    }
    return null;
}

// ===== ОТРИМАННЯ ІМЕНІ КОРИСТУВАЧА =====
let username = getCookie('github_username') || 'LubomuG';
$('#username').val(username);

// ===== ФУНКЦІЇ ЗАПИТІВ =====
async function fetchUser() {
    const url = `https://api.github.com/users/${username}`;
    const response = await fetch(url, {
        headers: { Authorization: `Bearer ${GITHUB_TOKEN}` }
    });
    if (!response.ok) throw new Error(`Помилка ${response.status}`);
    return await response.json();
}

async function fetchRepos() {
    let allRepos = [];
    let page = 1;
    const perPage = 100; // максимум на сторінку

    while (true) {
        const url = `https://api.github.com/users/${username}/repos?per_page=${perPage}&page=${page}`;
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${GITHUB_TOKEN}` }
        });
        if (!response.ok) throw new Error(`Помилка ${response.status}`);
        const repos = await response.json();
        if (repos.length === 0) break;
        allRepos = allRepos.concat(repos);
        page++;
        // GitHub дозволяє максимум 100 на сторінку, але обмежимо, щоб уникнути зайвих запитів
        if (repos.length < perPage) break;
    }
    return allRepos;
}

// ===== ВІДОБРАЖЕННЯ ПРОФІЛЮ =====
function renderProfile(user) {
    const profileHtml = `
        <img class="avatar" src="${user.avatar_url}" alt="${user.login}">
        <h2>${user.name || user.login}</h2>
        <p class="bio">${user.bio || '🖐️ Життєпис відсутній'}</p>
        <p><i class="fa-solid fa-location-arrow"></i> ${user.location || 'Невідомо'}</p>
        <p><i class="fa-regular fa-envelope"></i> ${user.email || 'не вказано'}</p>
        <a href="${user.html_url}" target="_blank"><i class="fa-brands fa-square-github"></i> GitHub Profile</a>
    `;
    $('#profile-card').html(profileHtml);
}

// ===== ВІДОБРАЖЕННЯ ПРОЄКТІВ (фільтр за описом "portfolio_js") =====
function renderProjects(repos) {
    const filtered = repos.filter(repo => 
        repo.description && repo.description.includes('portfolio_js')
    );

    const $grid = $('#projects-grid');
    $grid.empty();

    if (filtered.length === 0) {
        $grid.html('<div class="no-projects">😕 Немає проєктів з тегом "portfolio_js"</div>');
        return;
    }

    filtered.forEach(repo => {
        const description = repo.description || 'Опис відсутній';
        const stars = repo.stargazers_count;
        const language = repo.language || 'Різне';
        const updated = new Date(repo.updated_at).toLocaleDateString('uk-UA');

        const card = `
            <div class="project-card">
                <h3>${repo.name}</h3>
                <div class="language"><i class="fa-solid fa-code"></i> ${language}</div>
                <p class="description">${description}</p>
                <div class="meta">
                    <span><i class="fa-regular fa-star"></i> ${stars}</span>
                    <span><i class="fa-regular fa-calendar"></i> ${updated}</span>
                    <span><i class="fa-regular fa-circle-check"></i> ${repo.open_issues} issues</span>
                </div>
                <div class="card-footer">
                    <a href="${repo.html_url}" target="_blank" class="btn"><i class="fa-brands fa-github"></i> Репозиторій</a>
                    ${repo.homepage ? `<a href="${repo.homepage}" target="_blank" class="btn"><i class="fa-solid fa-globe"></i> Демо</a>` : ''}
                </div>
            </div>
        `;
        $grid.append(card);
    });
}

// ===== ОСНОВНА ФУНКЦІЯ ЗАВАНТАЖЕННЯ =====
async function loadPortfolio() {
    // Показуємо завантаження
    $('#profile-card').html('<p style="color:white; text-align:center;">🔍 Завантаження профілю...</p>');
    $('#projects-grid').html('<div class="no-projects">⏳ Завантаження репозиторіїв...</div>');

    try {
        const [user, repos] = await Promise.all([fetchUser(), fetchRepos()]);
        renderProfile(user);
        renderProjects(repos);
    } catch (error) {
        console.error(error);
        $('#profile-card').html(`<p style="color:#ffaaaa; text-align:center;">❌ Помилка: ${error.message}</p>`);
        $('#projects-grid').html(`<div class="no-projects">❌ Не вдалося завантажити дані</div>`);
    }
}

// ===== ЗМІНА КОРИСТУВАЧА =====
$('#load-btn').on('click', function() {
    const newUsername = $('#username').val().trim();
    if (newUsername && newUsername !== username) {
        username = newUsername;
        setCookie('github_username', username);
        loadPortfolio();
    } else if (newUsername) {
        // те саме ім'я – просто перезавантажити
        loadPortfolio();
    } else {
        alert('Будь ласка, введіть ім’я користувача GitHub');
    }
});

// ===== СТАРТ =====
loadPortfolio();