// ===== Barre de navigation unifiée =====
// Injectée de la même façon sur toutes les pages : une seule source,
// donc le menu est toujours identique. La page où l'on se trouve est surlignée.
// Les boutons d'action présents sur la page (⟳ Cours) sont remontés dans
// cette même barre, à droite des liens.
(function () {
  var PAGES = [
    { href: "index.html", label: "Portefeuille" },
    { href: "evolution.html", label: "Évolution" }
  ];

  // Boutons d'action éventuellement présents sur la page, à intégrer à la barre
  var BOUTONS_ACTIONS = ["btn-cours"];

  function pageCourante() {
    var p = String(location.pathname.split("/").pop() || "");
    return p === "" ? "index.html" : p;
  }

  function construire() {
    var courante = pageCourante();
    var nav = document.createElement("nav");
    nav.className = "nav-unifie";
    // Burger : visible uniquement sur mobile (CSS) ; ouvre/ferme la liste des pages
    var html = '<button type="button" class="nav-burger" aria-label="Ouvrir le menu" aria-expanded="false">\u2630</button>';
    html += '<div class="nav-liens">';
    PAGES.forEach(function (p) {
      html += '<a href="' + p.href + '"' +
        (p.href === courante ? ' class="actif" aria-current="page"' : '') +
        '>' + p.label + '</a>';
    });
    html += '</div><div class="nav-actions"></div>';
    nav.innerHTML = html;
    return nav;
  }

  window.navInjecter = function () {
    try {
      var existante = document.querySelector(".nav-unifie");
      if (existante) existante.remove();
      var nav = construire();

      // Remonter les boutons d'action de la page dans la barre
      var actions = nav.querySelector(".nav-actions");
      BOUTONS_ACTIONS.forEach(function (id) {
        var btn = document.getElementById(id);
        if (btn) {
          btn.removeAttribute("hidden");
          actions.appendChild(btn);
        }
      });

      var header = document.querySelector("header.site");
      if (header && header.nextSibling) {
        header.parentNode.insertBefore(nav, header.nextSibling);
      } else {
        document.body.insertBefore(nav, document.body.firstChild);
      }

      // Burger : ouvre/ferme la liste des pages sur mobile
      var burger = nav.querySelector(".nav-burger");
      burger.addEventListener("click", function () {
        var ouvert = nav.classList.toggle("nav-ouvert");
        burger.setAttribute("aria-expanded", ouvert ? "true" : "false");
      });
    } catch (e) {
      // La page reste utilisable même si la barre ne peut pas être construite
    }
  };

  document.addEventListener("DOMContentLoaded", window.navInjecter);

  // ===== Service worker : toujours la dernière version publiée =====
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(function () {
      // Sans service worker, la page fonctionne normalement
    });
  }
})();
