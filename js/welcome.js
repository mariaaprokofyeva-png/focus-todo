
// Кнопка перехода к планировщику
const startButton = document.getElementById("start-button");

// Защита от повторного нажатия
let isLeaving = false;

// Проверка настроек анимации пользователя
const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);

// Переход на страницу планировщика
startButton.addEventListener("click", (event) => {

    // Сохраняем стандартное открытие в новой вкладке
    if (
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
    ) {
        return;
    }

    // Отключаем мгновенный переход
    event.preventDefault();

    if (isLeaving) {
        return;
    }

    isLeaving = true;

    const targetPage = startButton.href;

    // Переход без анимации, если она отключена
    if (reducedMotion.matches) {
        window.location.href = targetPage;
        return;
    }

    // Запускаем CSS-анимацию исчезновения
    document.body.classList.add("page-leaving");

    // Открываем планировщик после завершения анимации
    setTimeout(() => {
        window.location.href = targetPage;
    }, 400);

});

// Восстановление страницы при возврате назад
window.addEventListener("pageshow", () => {
    document.body.classList.remove("page-leaving");
    isLeaving = false;
});
