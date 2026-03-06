document.addEventListener('DOMContentLoaded', () => {
    // 1. Mobile Menu Toggle
    const mobileBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (mobileBtn && navLinks) {
        mobileBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            const icon = mobileBtn.querySelector('i');
            if (icon) {
                if (navLinks.classList.contains('active')) {
                    icon.classList.remove('fa-bars');
                    icon.classList.add('fa-xmark');
                } else {
                    icon.classList.remove('fa-xmark');
                    icon.classList.add('fa-bars');
                }
            }
        });
    }

    // 2. Auth State Check
    initializeAuthState();

    // 3. Forms Handling (Login/Register)
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', handleFormSubmit);
    });

    // 4. Logout Handler
    document.addEventListener('click', (e) => {
        if (e.target.id === 'logout-btn' || e.target.closest('#logout-btn')) {
            e.preventDefault();
            localStorage.removeItem('bico_certo_user');
            window.location.href = 'index.html';
        }
    });

    // 5. User Dropdown Toggle
    const userMenu = document.querySelector('.user-menu');
    if (userMenu) {
        userMenu.addEventListener('click', (e) => {
            e.stopPropagation();
            const dropdown = document.getElementById('user-dropdown');
            if (dropdown) dropdown.classList.toggle('show');
        });
    }

    // Close dropdowns on outside click
    document.addEventListener('click', () => {
        const dropdown = document.getElementById('user-dropdown');
        if (dropdown) dropdown.classList.remove('show');
    });

    // 6. Dynamic Dashboard Rendering
    if (window.location.pathname.includes('prestador-dashboard.html')) {
        renderProviderDashboard();
    }

    if (window.location.pathname.includes('cliente.html') || window.location.pathname.includes('index.html')) {
        setupSearchFilters();
        if (window.location.pathname.includes('cliente.html')) {
            filterProfessionals();
        }
    }

    // 7. Initialize Chat if on chat page
    if (window.location.pathname.includes('chat.html')) {
        initChat();
    }
});

// Auth Logic
function initializeAuthState() {
    const user = JSON.parse(localStorage.getItem('bico_certo_user'));
    const navLinksContainer = document.querySelector('.nav-links');

    if (!navLinksContainer) return;

    if (user) {
        // User logged in
        let dashboardLink = user.type === 'prestador' ? 'prestador-dashboard.html' : 'cliente-dashboard.html';

        navLinksContainer.innerHTML = `
            <a href="cliente.html" class="nav-item">Encontrar Profissionais</a>
            <a href="como-funciona.html" class="nav-item">Como Funciona</a>
            <a href="chat.html" class="nav-item">
                <i class="fa-regular fa-comment-dots"></i> Mensagens
            </a>
            <div class="user-menu" id="user-menu">
                <img src="${user.photo || 'https://ui-avatars.com/api/?name=' + user.name + '&background=10B981&color=fff'}" alt="User" class="user-avatar">
                <span style="font-weight: 600; color: var(--secondary);">${user.name.split(' ')[0]}</span>
                <i class="fa-solid fa-chevron-down" style="font-size: 0.8rem; color: var(--text-muted);"></i>
                
                <div class="user-dropdown" id="user-dropdown">
                    <a href="perfil.html"><i class="fa-solid fa-user"></i> Editar Perfil</a>
                    <a href="${dashboardLink}"><i class="fa-solid fa-gauge"></i> Meu Dashboard</a>
                    ${user.type === 'prestador' ? '<a href="planos.html"><i class="fa-solid fa-star"></i> Meu Plano</a>' : ''}
                    <a href="#" id="logout-btn"><i class="fa-solid fa-right-from-bracket"></i> Sair</a>
                </div>
            </div>
        `;
    } else {
        // Not logged in
        navLinksContainer.innerHTML = `
            <a href="cliente.html" class="nav-item">Encontrar Profissionais</a>
            <a href="como-funciona.html" class="nav-item">Como Funciona</a>
            <a href="prestador-auth.html" class="btn btn-outline" style="padding: 10px 20px;">Sou Profissional</a>
            <a href="cliente-auth.html" class="btn btn-primary" style="padding: 10px 20px;">Entrar / Cadastrar</a>
        `;
    }
}

// Switch Auth Tabs (Login/Register)
window.switchAuthTab = function (tabName) {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');

    // reset styles
    tabLogin.style.color = 'var(--text-muted)';
    tabLogin.style.borderBottom = 'none';
    tabRegister.style.color = 'var(--text-muted)';
    tabRegister.style.borderBottom = 'none';

    if (tabName === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        tabLogin.style.color = 'var(--primary)';
        tabLogin.style.borderBottom = '2px solid var(--primary)';
    } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        tabRegister.style.color = 'var(--primary)';
        tabRegister.style.borderBottom = '2px solid var(--primary)';
    }
}

// Auth Logic
async function handleFormSubmit(e) {
    const form = e.target;
    // Don't intercept search forms
    if (form.classList.contains('search-bar')) return;

    // Auth Forms Action
    if (form.action && form.action.includes('dashboard') || form.closest('.auth-card') || form.dataset.auth) {
        e.preventDefault();

        const isRegister = form.dataset.type === 'register';
        const typeRole = window.location.pathname.includes('prestador-auth') ? 'PRESTADOR' : 'CONTRATANTE';

        const submitBtn = form.querySelector('.btn-submit');
        const originalBtnText = submitBtn ? submitBtn.innerText : '';
        if (submitBtn) {
            submitBtn.innerText = 'Processando...';
            submitBtn.disabled = true;
        }

        let bodyData = {};
        let endpoint = '';

        if (isRegister) {
            const nameInput = form.querySelector('#reg-name');
            const emailInput = form.querySelector('#reg-email');
            const phoneInput = form.querySelector('#reg-phone');
            const passwordInput = form.querySelector('#reg-password');

            if (!nameInput || !emailInput || !passwordInput) {
                if (submitBtn) { submitBtn.innerText = originalBtnText; submitBtn.disabled = false; }
                return;
            }

            endpoint = 'http://localhost:3000/api/auth/register';
            bodyData = {
                name: nameInput.value,
                email: emailInput.value,
                phone: phoneInput ? phoneInput.value : '',
                password: passwordInput.value,
                role: typeRole
            };
        } else {
            const emailInput = form.querySelector('input[type="email"]');
            const passwordInput = form.querySelector('input[type="password"]');

            if (!emailInput || !passwordInput) {
                if (submitBtn) { submitBtn.innerText = originalBtnText; submitBtn.disabled = false; }
                return;
            }

            endpoint = 'http://localhost:3000/api/auth/login';
            bodyData = {
                email: emailInput.value,
                password: passwordInput.value
            };
        }

        try {
            // Requisição para o backend
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bodyData)
            });

            const data = await response.json();

            if (data.success) {
                const user = {
                    id: data.data.user.id,
                    name: data.data.user.name,
                    email: data.data.user.email,
                    type: data.data.user.role === 'PRESTADOR' ? 'prestador' : 'cliente',
                    token: data.data.token,
                    photo: data.data.user.photo || ''
                };

                localStorage.setItem('bico_certo_user', JSON.stringify(user));

                // Redirecionamento
                window.location.href = user.type === 'prestador' ? 'prestador-dashboard.html' : 'cliente.html';
            } else {
                alert(data.message || 'Erro ao comunicar com o servidor.');
            }
        } catch (error) {
            console.error('Auth error:', error);
            alert('Erro de conexão com o servidor. Tente novamente mais tarde.');
        } finally {
            if (submitBtn) {
                submitBtn.innerText = originalBtnText;
                submitBtn.disabled = false;
            }
        }
    }
}

// Dashboard Mock Logic
function renderProviderDashboard() {
    const user = JSON.parse(localStorage.getItem('bico_certo_user'));
    if (!user || user.type !== 'prestador') {
        window.location.href = 'prestador-auth.html';
        return;
    }

    const userNameElement = document.getElementById('dash-user-name');
    if (userNameElement) userNameElement.textContent = user.name;
}

// Chat Mock Logic
function initChat() {
    const chatList = document.querySelector('.chat-list');
    const chatMessages = document.querySelector('.chat-messages');
    const chatInput = document.querySelector('.chat-input input');
    const sendBtn = document.querySelector('.btn-send');
    const activeHeader = document.getElementById('chat-active-header');
    const emptyHeader = document.getElementById('chat-empty-header');
    const activeName = document.getElementById('chat-active-name');
    const activeRole = document.getElementById('chat-active-role');
    const activeAvatar = document.getElementById('chat-active-avatar');

    // Check URL parameters for starting a new chat
    const urlParams = new URLSearchParams(window.location.search);
    const contactId = urlParams.get('contactId');
    const contactName = urlParams.get('contactName');
    const contactRole = urlParams.get('contactRole');

    // Load chats from LocalStorage or initialize
    let localChats = JSON.parse(localStorage.getItem('bico_certo_chats')) || [];

    // If a new chat is started via URL, add it if it doesn't exist
    if (contactId && contactName) {
        let existingChatIndex = localChats.findIndex(c => c.id === contactId);

        if (existingChatIndex === -1) {
            localChats.unshift({
                id: contactId,
                name: contactName,
                role: contactRole || 'Profissional',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                msg: 'Inicie uma conversa',
                messages: []
            });
        } else {
            // Move to top
            const chatToMove = localChats.splice(existingChatIndex, 1)[0];
            localChats.unshift(chatToMove);
        }
        localStorage.setItem('bico_certo_chats', JSON.stringify(localChats));

        // Clear URL without refreshing
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    let activeChatId = localChats.length > 0 ? localChats[0].id : null;

    // Functions to render
    const renderChatList = () => {
        if (!chatList) return;
        if (localChats.length === 0) {
            chatList.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 20px;">Nenhuma conversa iniciada.</p>';
            return;
        }

        chatList.innerHTML = localChats.map(u => `
            <div class="chat-contact ${u.id === activeChatId ? 'active' : ''}" data-id="${u.id}">
                <div class="contact-avatar">
                    <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=random&color=fff" alt="${u.name}">
                </div>
                <div class="contact-info">
                    <div class="contact-name">${u.name} <span class="contact-time">${u.time}</span></div>
                    <div class="contact-last-msg">${u.msg}</div>
                </div>
            </div>
        `).join('');

        // Add Click listeners
        document.querySelectorAll('.chat-contact').forEach(el => {
            el.addEventListener('click', (e) => {
                activeChatId = e.currentTarget.getAttribute('data-id');
                renderChatList();
                renderMessages();
            });
        });
    };

    const renderMessages = () => {
        if (!chatMessages) return;

        const activeChat = localChats.find(c => c.id === activeChatId);

        if (!activeChat) {
            activeHeader.style.display = 'none';
            emptyHeader.style.display = 'flex';
            chatMessages.innerHTML = `
                <div style="display: flex; height: 100%; align-items: center; justify-content: center; flex-direction: column; color: var(--text-muted);">
                    <i class="fa-regular fa-comments" style="font-size: 3rem; margin-bottom: 16px; opacity: 0.5;"></i>
                    <p>Nenhuma mensagem selecionada.</p>
                </div>
            `;
            return;
        }

        // Show header
        emptyHeader.style.display = 'none';
        activeHeader.style.display = 'flex';
        activeName.textContent = activeChat.name;
        activeRole.textContent = activeChat.role;
        activeAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(activeChat.name)}&background=10B981&color=fff`;

        if (activeChat.messages.length === 0) {
            chatMessages.innerHTML = `
                <div style="text-align: center; margin-bottom: 24px;">
                    <span style="background: rgba(255,255,255,0.8); padding: 4px 12px; border-radius: 12px; font-size: 0.8rem; font-weight: 600; color: var(--text-muted); box-shadow: var(--shadow-sm);">Comece a falar com ${activeChat.name}</span>
                </div>
           `;
        } else {
            chatMessages.innerHTML = activeChat.messages.map(m => `
                <div class="msg ${m.fromMe ? 'msg-sent' : 'msg-received'}">
                    ${m.text}
                    <span class="msg-time">${m.time}</span>
                </div>
            `).join('');
        }
        chatMessages.scrollTop = chatMessages.scrollHeight; // Auto-scroll
    };

    // Initialize Render
    renderChatList();
    renderMessages();

    // Send messages handler
    if (sendBtn && chatInput) {
        sendBtn.addEventListener('click', () => {
            const text = chatInput.value.trim();
            if (text && activeChatId) {
                const activeChat = localChats.find(c => c.id === activeChatId);
                const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                activeChat.messages.push({
                    text: text,
                    fromMe: true,
                    time: timeStr
                });

                activeChat.msg = text;
                activeChat.time = timeStr;

                // Move chat to top
                localChats = [activeChat, ...localChats.filter(c => c.id !== activeChatId)];
                localStorage.setItem('bico_certo_chats', JSON.stringify(localChats));

                chatInput.value = '';
                renderChatList();
                renderMessages();

                // Fake auto-reply
                setTimeout(() => {
                    const currentChatIndex = localChats.findIndex(c => c.id === activeChatId);
                    if (currentChatIndex > -1) {
                        localChats[currentChatIndex].messages.push({
                            text: 'Recebi sua mensagem! Logo entrarei em contato para darmos sequência.',
                            fromMe: false,
                            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        });
                        localChats[currentChatIndex].msg = 'Recebi sua mensagem!';
                        localStorage.setItem('bico_certo_chats', JSON.stringify(localChats));
                        renderChatList();
                        renderMessages();
                    }
                }, 1500 + Math.random() * 2000); // 1.5 to 3.5 sec delay
            }
        });

        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendBtn.click();
        });
    }
}

// Search and Filters Logic
function setupSearchFilters() {
    const searchForm = document.querySelector('.search-bar');
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            const action = searchForm.getAttribute('action');
            if (action && !window.location.pathname.includes('cliente.html')) {
                // let it submit normally to redirect
                return;
            } else if (window.location.pathname.includes('cliente.html')) {
                e.preventDefault();
                // Simulation of filtering
                filterProfessionals();
            }
        });
    }

    const filters = document.querySelectorAll('.filter-select, .filter-input');
    filters.forEach(filter => {
        filter.addEventListener('change', filterProfessionals);
        filter.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') filterProfessionals();
        });
    });
}

async function filterProfessionals() {
    const proGrid = document.querySelector('.pro-grid');
    if (!proGrid) return;

    const catFilter = document.getElementById('cat-filter');
    const locationFilter = document.querySelector('.filter-input'); // "Bairro, CEP ou Cidade"

    // Obter valores
    const categoria = catFilter ? catFilter.value : '';
    const buscaTexto = locationFilter ? locationFilter.value : '';

    // Simulando coordenadas GPS do usuário hipotético para testar a busca por proximidade
    const userLat = -23.5505; // Ex: São Paulo
    const userLng = -46.6333;
    const radius = 20; // km

    proGrid.style.opacity = '0.5';

    try {
        let url = `http://localhost:3000/api/search?lat=${userLat}&lng=${userLng}&radius=${radius}&query=${buscaTexto}`;

        const res = await fetch(url);
        const json = await res.json();

        if (json.success && json.data.length > 0) {
            proGrid.innerHTML = ''; // Limpar antigos (na prática precisaríamos montar os HTMLs dinâmicos)

            json.data.forEach(provider => {
                const badgeStr = provider.plan === 'ALFA' ? '<span class="badge badge-gold" style="font-size: 0.65rem;"><i class="fa-solid fa-crown"></i> Ouro</span>' : '';
                const proHTML = `
                <div class="pro-card">
                    <div class="pro-header">
                        <img src="${provider.photo || `https://ui-avatars.com/api/?name=${provider.name}&background=random&color=fff`}" class="pro-photo">
                        <div class="pro-info">
                            <h3>${provider.name} ${badgeStr}</h3>
                            <span class="pro-category">Prestador</span>
                            <div class="pro-rating">
                                <i class="fa-solid fa-star star"></i> ${(Math.random() * (5 - 4) + 4).toFixed(1)} 
                            </div>
                        </div>
                    </div>
                    <div class="pro-body">
                        <p class="pro-desc">Profissional encontrado no sistema (${provider.city || 'SP'})</p>
                        <div class="pro-meta">
                            <span><i class="fa-solid fa-location-dot" style="color: var(--primary);"></i> ${provider.distance ? provider.distance.toFixed(1) + 'km' : 'No limite de distância'}</span>
                        </div>
                    </div>
                    <div class="pro-footer">
                        <a href="chat.html?contactId=${provider.id}&contactName=${encodeURIComponent(provider.name)}&contactRole=${encodeURIComponent('Prestador')}" class="btn btn-outline"><i class="fa-regular fa-comment"></i> Mensagem</a>
                        <button class="btn btn-primary" onclick="alert('Solicitação de serviço enviada para ${provider.name}!')"><i class="fa-solid fa-handshake"></i> Contratar</button>
                    </div>
                </div>
                `;
                proGrid.insertAdjacentHTML('beforeend', proHTML);
            });
        } else {
            proGrid.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 40px; width: 100%;">Nenhum profissional encontrado na sua região com esses critérios.</p>';
        }
    } catch (err) {
        console.error('API Error', err);
        proGrid.innerHTML = '<p style="text-align: center; color: var(--danger); padding: 40px; width: 100%;">Erro ao buscar profissionais. Tente novamente mais tarde.</p>';
        // Se a API não estiver rodando
    } finally {
        setTimeout(() => {
            proGrid.style.opacity = '1';
        }, 400);
    }
}
