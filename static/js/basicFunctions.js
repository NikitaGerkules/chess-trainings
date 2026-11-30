let darkModeSwitch = document.getElementById('darkMode'); //must be on all pages, activates dark mode switch

if (localStorage.getItem('theme') === 'dark') {
    toggleDarkTheme(true);
    darkModeSwitch.checked = true;
}

darkModeSwitch.addEventListener('change', function () {
    toggleDarkTheme(this.checked);
})


function toggleDarkTheme(enable) {
    if (enable) {
        document.body.classList.add('dark-theme');
        localStorage.setItem('theme', 'dark');
    } else {
        document.body.classList.remove('dark-theme');
        localStorage.setItem('theme', 'light');
    }
}

function getCSRFToken() {
    return document.querySelector('[name=csrfmiddlewaretoken]').value;
}