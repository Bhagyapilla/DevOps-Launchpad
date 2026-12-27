
const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

menuToggle.addEventListener("click", function () {
    navigation.classList.toggle("open");
});

const navLinks = document.querySelectorAll("#navigation a");

navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
        navigation.classList.remove("open");
    });
});

console.log("DevOps Launchpad website loaded successfully!");
