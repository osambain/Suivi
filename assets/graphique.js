// ===== Page Évolution : graphique de la valeur du portefeuille =====
// Chaque jour, la valeur totale est enregistrée (instantané quotidien) et
// un point vient s'ajouter à la courbe. Le tracé est dessiné en SVG, sans
// aucune dépendance.

(function () {
  var LARGEUR = 640;
  var HAUTEUR = 260;
  var MARGE_GAUCHE = 70;
  var MARGE_DROITE = 16;
  var MARGE_HAUT = 16;
  var MARGE_BAS = 30;
  var DEVISE_DEFAUT = null;

  function $(id) { return document.getElementById(id); }

  function dateLisible(iso) {
    var parts = iso.split("-");
    return parts[2] + "/" + parts[1] + "/" + parts[0].slice(2);
  }

  function choixDevise(instantanes) {
    var select = $("choix-devise");
    var devises = [];
    instantanes.forEach(function (i) {
      if (devises.indexOf(i.devise) < 0) devises.push(i.devise);
    });
    if (devises.indexOf(DEVISE_DEFAUT) < 0) DEVISE_DEFAUT = devises[0] || null;
    if (devises.length <= 1) {
      $("bloc-devise").hidden = true;
    } else {
      $("bloc-devise").hidden = false;
      select.innerHTML = devises.map(function (d) {
        return '<option value="' + d + '"' + (d === DEVISE_DEFAUT ? " selected" : "") + '>' + d + '</option>';
      }).join("");
    }
    return DEVISE_DEFAUT;
  }

  function dessiner() {
    var conteneur = $("graphe");
    var bilan = $("graphe-bilan");
    var instantanes = STOCKAGE.instantanes();
    var devise = choixDevise(instantanes);

    var points = instantanes.filter(function (i) { return i.devise === devise; });

    if (points.length === 0) {
      conteneur.innerHTML = '<p class="vide">Pas encore d\'historique : la valeur du jour sera enregistrée ' +
        'automatiquement (les cours crypto sont rafraîchis au passage).</p>';
      bilan.textContent = "";
      return;
    }

    if (points.length < 2) {
      conteneur.innerHTML = '<p class="vide">Un seul point pour l\'instant (' + dateLisible(points[0].date) +
        ' : ' + SUIVI.formaterMontant(points[0].valeur, devise) + '). Revenez demain pour voir la courbe apparaître.</p>';
      bilan.textContent = "";
      return;
    }

    var valeurs = points.map(function (p) { return p.valeur; });
    var min = Math.min.apply(null, valeurs);
    var max = Math.max.apply(null, valeurs);
    if (min === max) {
      var marge = Math.abs(min) * 0.05 || 1;
      min -= marge;
      max += marge;
    }

    function x(i) {
      return MARGE_GAUCHE + (i / (points.length - 1)) * (LARGEUR - MARGE_GAUCHE - MARGE_DROITE);
    }
    function y(v) {
      return MARGE_HAUT + (1 - (v - min) / (max - min)) * (HAUTEUR - MARGE_HAUT - MARGE_BAS);
    }

    var segments = points.map(function (p, i) {
      return x(i).toFixed(1) + "," + y(p.valeur).toFixed(1);
    });
    var aire = "M " + x(0).toFixed(1) + "," + (HAUTEUR - MARGE_BAS).toFixed(1) +
      " L " + segments.join(" L ") +
      " L " + x(points.length - 1).toFixed(1) + "," + (HAUTEUR - MARGE_BAS).toFixed(1) + " Z";

    var dernier = points[points.length - 1];
    var premier = points[0];
    var variation = dernier.valeur - premier.valeur;
    var variationPct = premier.valeur > 0 ? (variation / premier.valeur) * 100 : 0;
    var classe = variation >= 0 ? "positif" : "negatif";
    var signe = variation >= 0 ? "+" : "";

    conteneur.innerHTML =
      '<svg viewBox="0 0 ' + LARGEUR + ' ' + HAUTEUR + '" class="graphe" role="img" ' +
      'aria-label="Évolution de la valeur du portefeuille">' +
      '<line x1="' + MARGE_GAUCHE + '" y1="' + (HAUTEUR - MARGE_BAS) + '" x2="' + (LARGEUR - MARGE_DROITE) +
      '" y2="' + (HAUTEUR - MARGE_BAS) + '" class="graphe-axe" />' +
      '<line x1="' + MARGE_GAUCHE + '" y1="' + MARGE_HAUT + '" x2="' + MARGE_GAUCHE +
      '" y2="' + (HAUTEUR - MARGE_BAS) + '" class="graphe-axe" />' +
      '<text x="' + (MARGE_GAUCHE - 8) + '" y="' + (y(max) + 4) + '" text-anchor="end" class="graphe-etiquette">' +
      SUIVI.formaterMontant(max, devise) + '</text>' +
      '<text x="' + (MARGE_GAUCHE - 8) + '" y="' + (y(min) + 4) + '" text-anchor="end" class="graphe-etiquette">' +
      SUIVI.formaterMontant(min, devise) + '</text>' +
      '<path d="' + aire + '" class="graphe-aire" />' +
      '<polyline points="' + segments.join(" ") + '" class="graphe-courbe" />' +
      '<circle cx="' + x(points.length - 1).toFixed(1) + '" cy="' + y(dernier.valeur).toFixed(1) +
      '" r="4" class="graphe-point" />' +
      '<text x="' + MARGE_GAUCHE + '" y="' + (HAUTEUR - 8) + '" class="graphe-etiquette">' +
      dateLisible(premier.date) + '</text>' +
      '<text x="' + (LARGEUR - MARGE_DROITE) + '" y="' + (HAUTEUR - 8) + '" text-anchor="end" class="graphe-etiquette">' +
      dateLisible(dernier.date) + '</text>' +
      '</svg>';

    bilan.innerHTML = dateLisible(premier.date) + " → " + dateLisible(dernier.date) + " : " +
      '<span class="' + classe + '">' + SUIVI.formaterMontant(variation, devise) +
      " (" + signe + variationPct.toFixed(2).replace(".", ",") + " %)</span>";
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("choix-devise").addEventListener("change", function (e) {
      DEVISE_DEFAUT = e.target.value;
      dessiner();
    });

    dessiner();
    window.addEventListener("suivi:maj", dessiner);
  });
})();
