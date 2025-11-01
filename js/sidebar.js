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

        document.getElementById('darkMode').addEventListener('change', (e) => {
            this.toggleDarkTheme(e.target.checked);
        });
        
        
        let orientationToggle = document.getElementById('orientation');
        if(board.orientation()==="black") orientationToggle.checked = true;
        orientationToggle.addEventListener('change', (e) => {
            flipOrientation();
        });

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
        const response = await fetch('../components/sidebar.html');

        const html = await response.text();

        document.body.insertAdjacentHTML('beforeend', html);

        initSidebar();

    } catch (error) {
        console.error('Не удалось загрузить шторку:', error);
    }
}

loadSidebar();