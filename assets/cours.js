// ===== Cours automatiques et instantané quotidien =====
// Les crypto-monnaies sont rafraîchies via l'API publique CoinGecko
// (accessible directement depuis le navigateur, sans clé).
// Les actions et ETF ne peuvent pas être interrogées automatiquement ici :
// les services de bourse bloquent les requêtes venant d'une simple page web
// (CORS), leur prix se saisit donc à la main.
//
// Au premier chargement de la journée, les cours crypto sont rafraîchis puis
// la valeur totale du jour est enregistrée : c'est ce qui alimente le
// graphique d'évolution, un point par jour.

(function () {
  function formaterMontant(valeur, devise) {
    try {
      return new Intl.NumberFormat("fr-FR", { style: "currency", currency: devise }).format(valeur);
    } catch (e) {
      return valeur.toFixed(2) + " " + devise;
    }
  }

  // Prix d'une crypto dans sa devise, via CoinGecko
  function prixCoinGecko(actif) {
    var id = actif.coingeckoId || actif.symbole;
    var devise = actif.devise.toLowerCase();
    var url = "https://api.coingecko.com/api/v3/simple/price?ids=" + encodeURIComponent(id) +
      "&vs_currencies=" + encodeURIComponent(devise);
    return fetch(url, { headers: { accept: "application/json" } }).then(function (rep) {
      if (!rep.ok) throw new Error("CoinGecko a répondu " + rep.status);
      return rep.json();
    }).then(function (donnees) {
      var prix = donnees && donnees[id] && donnees[id][devise];
      if (typeof prix !== "number") throw new Error("Prix introuvable sur CoinGecko (id « " + id + " »)");
      return prix;
    });
  }

  // Rafraîchit tous les actifs crypto automatiques. Retourne une promesse
  // résumant ce qui a été mis à jour et ce qui a échoué.
  function rafraichirCours() {
    var actifs = window.STOCKAGE.actifs().filter(function (a) { return a.auto && a.type === "crypto"; });
    var misesAJour = [];
    var echecs = [];

    var travaux = actifs.map(function (actif) {
      return prixCoinGecko(actif).then(function (prix) {
        window.STOCKAGE.modifierActif(actif.id, { prixCours: prix, dateCours: new Date().toISOString() });
        misesAJour.push({ nom: actif.nom, prix: prix });
      }).catch(function (e) {
        echecs.push({ nom: actif.nom, erreur: (e && e.message) || "Erreur inconnue" });
      });
    });

    return Promise.all(travaux).then(function () {
      return { misesAJour: misesAJour, echecs: echecs };
    });
  }

  // Premier chargement de la journée : cours à jour puis instantané enregistré.
  // Les ouvertures suivantes de la même journée ne refont pas d'appel réseau.
  function instantaneQuotidien() {
    if (window.STOCKAGE.instantaneDuJourPresent()) return Promise.resolve(false);
    return rafraichirCours().then(function () {
      window.STOCKAGE.enregistrerInstantaneDuJour();
      window.dispatchEvent(new Event("suivi:maj"));
      return true;
    }).catch(function () {
      return false;
    });
  }

  window.SUIVI = {
    rafraichirCours: rafraichirCours,
    instantaneQuotidien: instantaneQuotidien,
    formaterMontant: formaterMontant
  };

  document.addEventListener("DOMContentLoaded", instantaneQuotidien);
})();
