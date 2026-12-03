
// =====================================
// DOUBTDETECT AI - MAIN JAVASCRIPT
// =====================================


// 1. MOBILE NAVIGATION MENU

const menuButton = document.querySelector(".menu-toggle");
const navMenu = document.querySelector(".nav-links");

if (menuButton && navMenu) {
    menuButton.addEventListener("click", function () {
        navMenu.classList.toggle("active");
    });
}


// 2. STUDENT DASHBOARD - START QUIZ

function startQuiz(subject) {
    window.location.href =
        "quiz.html?subject=" + encodeURIComponent(subject);
}


// 3. LOGIN FORM DEMO

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        alert("Login interface working! Backend authentication will be connected later.");
    });
}


// 4. REGISTRATION FORM DEMO

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const password = document.getElementById("password").value;
        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const message = document.getElementById("message");

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match!";
            return;
        }

        message.textContent =
            "Registration successful! Backend will be connected later.";
    });
}


// 5. PASSWORD SHOW / HIDE

function togglePassword() {
    const password = document.getElementById("password");

    if (!password) return;

    password.type =
        password.type === "password" ? "text" : "password";
}


// 6. ROLE SELECTION

function selectRole(role, button) {
    const roleButtons = document.querySelectorAll(".role-btn");

    roleButtons.forEach(function (btn) {
        btn.classList.remove("selected");
    });

    if (button) {
        button.classList.add("selected");
    }

    console.log("Selected role:", role);
}


// 7. GENERAL WELCOME MESSAGE

console.log("DOUBTDETECT AI JavaScript loaded successfully!");
