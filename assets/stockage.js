// ===== Stockage local des données =====
// Toutes les données vivent dans le navigateur (localStorage) : les actifs
// du portefeuille et les instantanés quotidiens de la valeur totale.
// Aucune donnée n'est envoyée sur Internet.

(function () {
  var CLE_ACTIFS = "suivi-investissements-actifs";
  var CLE_INSTANTANES = "suivi-investissements-instantanes";

  var TYPES = ["action", "etf", "crypto", "livret", "autre"];
  var LIBELLES = { action: "Action", etf: "ETF", crypto: "Crypto", livret: "Livret", autre: "Autre" };

  function lire(cle, defaut) {
    try {
      var brut = localStorage.getItem(cle);
      return brut ? JSON.parse(brut) : defaut;
    } catch (e) {
      return defaut;
    }
  }

  function ecrire(cle, valeur) {
    try {
      localStorage.setItem(cle, JSON.stringify(valeur));
    } catch (e) {
      // Stockage indisponible (navigation privée stricte) : on ignore
    }
  }

  function nombre(valeur) {
    var n = Number(String(valeur == null ? "" : valeur).replace(",", "."));
    return isFinite(n) ? n : 0;
  }

  // Date du jour au format AAAA-MM-JJ, dans le fuseau de l'appareil
  function dateDuJour() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var j = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + j;
  }

  window.STOCKAGE = {
    TYPES: TYPES,
    LIBELLES: LIBELLES,
    nombre: nombre,
    dateDuJour: dateDuJour,

    // ----- Actifs -----
    actifs: function () {
      return lire(CLE_ACTIFS, []);
    },
    enregistrerActifs: function (actifs) {
      ecrire(CLE_ACTIFS, actifs);
      window.dispatchEvent(new Event("suivi:maj"));
    },
    ajouterActif: function (donnees) {
      var actifs = lire(CLE_ACTIFS, []);
      var actif = {
        id: "actif-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        nom: String(donnees.nom || "").trim(),
        symbole: String(donnees.symbole || "").trim(),
        type: TYPES.indexOf(donnees.type) >= 0 ? donnees.type : "autre",
        quantite: nombre(donnees.quantite),
        prixAchat: nombre(donnees.prixAchat),
        prixCours: nombre(donnees.prixCours),
        devise: String(donnees.devise || "EUR").toUpperCase().slice(0, 3) || "EUR",
        auto: donnees.auto ? true : false,
        coingeckoId: String(donnees.coingeckoId || "").trim(),
        dateCours: donnees.dateCours || null
      };
      actifs.push(actif);
      ecrire(CLE_ACTIFS, actifs);
      window.dispatchEvent(new Event("suivi:maj"));
      return actif;
    },
    modifierActif: function (id, donnees) {
      var actifs = lire(CLE_ACTIFS, []);
      for (var i = 0; i < actifs.length; i++) {
        if (actifs[i].id === id) {
          var a = actifs[i];
          a.nom = String(donnees.nom || "").trim() || a.nom;
          a.symbole = String(donnees.symbole == null ? a.symbole : donnees.symbole).trim();
          if (TYPES.indexOf(donnees.type) >= 0) a.type = donnees.type;
          if (donnees.quantite != null) a.quantite = nombre(donnees.quantite);
          if (donnees.prixAchat != null) a.prixAchat = nombre(donnees.prixAchat);
          if (donnees.prixCours != null) a.prixCours = nombre(donnees.prixCours);
          if (donnees.devise) a.devise = String(donnees.devise).toUpperCase().slice(0, 3) || a.devise;
          if (donnees.auto != null) a.auto = donnees.auto ? true : false;
          if (donnees.coingeckoId != null) a.coingeckoId = String(donnees.coingeckoId).trim();
          ecrire(CLE_ACTIFS, actifs);
          window.dispatchEvent(new Event("suivi:maj"));
          return a;
        }
      }
      return null;
    },
    supprimerActif: function (id) {
      var actifs = lire(CLE_ACTIFS, []).filter(function (a) { return a.id !== id; });
      ecrire(CLE_ACTIFS, actifs);
      window.dispatchEvent(new Event("suivi:maj"));
    },

    // ----- Instantanés quotidiens (un point par jour et par devise) -----
    instantanes: function () {
      return lire(CLE_INSTANTANES, []);
    },
    instantaneDuJourPresent: function () {
      var jour = dateDuJour();
      return lire(CLE_INSTANTANES, []).some(function (i) { return i.date === jour; });
    },
    enregistrerInstantaneDuJour: function () {
      var actifs = lire(CLE_ACTIFS, []);
      if (actifs.length === 0) return false;
      var jour = dateDuJour();
      var totaux = {};
      actifs.forEach(function (a) {
        totaux[a.devise] = (totaux[a.devise] || 0) + a.quantite * a.prixCours;
      });
      var autres = lire(CLE_INSTANTANES, []).filter(function (i) { return i.date !== jour; });
      Object.keys(totaux).forEach(function (devise) {
        autres.push({ date: jour, devise: devise, valeur: totaux[devise] });
      });
      autres.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
      ecrire(CLE_INSTANTANES, autres);
      return true;
    },

    // ----- Totaux du portefeuille, par devise -----
    totaux: function () {
      var totaux = {};
      lire(CLE_ACTIFS, []).forEach(function (a) {
        var t = totaux[a.devise] || { investi: 0, valeur: 0 };
        t.investi += a.quantite * a.prixAchat;
        t.valeur += a.quantite * a.prixCours;
        totaux[a.devise] = t;
      });
      return totaux;
    }
  };
})();
