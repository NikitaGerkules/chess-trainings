loadSidebar();

class Sidebar {
    constructor() {
        this.sidebar = document.getElementById('sidebar');
        this.overlay = document.getElementById('overlay');
        this.closeBtn = document.getElementById('closeBtn');
        this.saveBtn = document.getElementById('saveBtn');
        
        this.init();
    }
    
    init() {
        // Обработчики событий
        this.closeBtn.addEventListener('click', () => this.close());
        this.overlay.addEventListener('click', () => this.close());
        this.saveBtn.addEventListener('click', () => this.saveSettings());
        
        // Обработчики для опций
        document.getElementById('darkMode').addEventListener('change', (e) => {
            this.toggleDarkTheme(e.target.checked);
        });
        
        document.getElementById('volume').addEventListener('input', (e) => {
            document.getElementById('volumeValue').textContent = e.target.value + '%';
        });
        
        // Загрузка сохраненных настроек
        this.loadSettings();
        
        // Закрытие по ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.close();
        });
    }
    
    open() {
        this.sidebar.classList.add('open');
        this.overlay.classList.add('show');
        document.body.style.overflow = 'hidden';
    }
    
    close() {
        this.sidebar.classList.remove('open');
        this.overlay.classList.remove('show');
        document.body.style.overflow = 'auto';
    }
    
    toggleDarkTheme(enable) {
        if (enable) {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    }
    
    saveSettings() {
        const settings = {
            darkMode: document.getElementById('darkMode').checked,
            notifications: document.getElementById('notifications').value,
            language: document.getElementById('language').value,
            volume: document.getElementById('volume').value
        };
        
        localStorage.setItem('appSettings', JSON.stringify(settings));
        alert('Настройки сохранены!');
        this.close();
    }
    
    loadSettings() {
        const saved = localStorage.getItem('appSettings');
        if (saved) {
            const settings = JSON.parse(saved);
            
            document.getElementById('darkMode').checked = settings.darkMode;
            document.getElementById('notifications').value = settings.notifications;
            document.getElementById('language').value = settings.language;
            document.getElementById('volume').value = settings.volume;
            document.getElementById('volumeValue').textContent = settings.volume + '%';
            
            this.toggleDarkTheme(settings.darkMode);
        }
    }
}

// Глобальная переменная для доступа к шторке
let sidebarInstance = null;

// Функция инициализации
function initSidebar() {
    sidebarInstance = new Sidebar();
    return sidebarInstance;
}

// Функция для открытия шторки (можно вызывать из любой страницы)
function openSidebar() {
    if (sidebarInstance) {
        sidebarInstance.open();
    }
}

async function loadSidebar() {
    try {
        const response = await fetch('../components/sidebar.html');
        
        const html = await response.text();

        document.body.insertAdjacentHTML('beforeend', html);

        initSidebar();
        
    } catch (error) {
        console.error('Не удалось загрузить шторку:', error);
    }
}