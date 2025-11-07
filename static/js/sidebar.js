class Sidebar {
    constructor() {
        this.sidebar = document.getElementById('sidebar');
        this.overlay = document.getElementById('overlay');
        this.closeBtn = document.getElementById('closeBtn');

        this.init();
    }

    init() {
        this.closeBtn.addEventListener('click', () => this.close());
        this.overlay.addEventListener('click', () => this.close());

        document.getElementById('darkMode').addEventListener('change', function () {
            toggleDarkTheme(this.checked);
            console.log('triggered theme change');
        }
        );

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
}

let sidebarInstance = null;

function initSidebar() {
    sidebarInstance = new Sidebar();
    return sidebarInstance;
}

function openSidebar() {
    if (sidebarInstance) {
        sidebarInstance.open();
    }
}

async function loadSidebar() {
    try {
        const response = await fetch('/components/sidebar/');

        const html = await response.text();

        document.body.insertAdjacentHTML('beforeend', html);

        initSidebar();

    } catch (error) {
        console.error('Error downloading sidebar:', error);
    }
}

document.addEventListener('DOMContentLoaded', () => { loadSidebar(); });