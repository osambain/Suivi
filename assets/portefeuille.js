// ===== Page Portefeuille : totaux, tableau et formulaire =====

(function () {
  var etat = { editionId: null };

  function $(id) { return document.getElementById(id); }

  function pourcent(valeur) {
    var signe = valeur > 0 ? "+" : "";
    return signe + valeur.toFixed(2).replace(".", ",") + " %";
  }

  function dateCoursLisible(iso) {
    if (!iso) return "cours jamais récupéré";
    try {
      return "cours du " + new Date(iso).toLocaleString("fr-FR");
    } catch (e) {
      return "";
    }
  }

  // ----- Totaux -----
  function afficherTotaux() {
    var conteneur = $("totaux");
    var totaux = STOCKAGE.totaux();
    var devises = Object.keys(totaux);
    if (devises.length === 0) {
      conteneur.innerHTML = '<div class="carte"><p class="libelle">Valeur totale</p><p class="montant">—</p></div>';
      return;
    }
    conteneur.innerHTML = devises.map(function (devise) {
      var t = totaux[devise];
      var pv = t.valeur - t.investi;
      var pvPct = t.investi > 0 ? (pv / t.investi) * 100 : 0;
      var classe = pv >= 0 ? "positif" : "negatif";
      return '<div class="carte">' +
        '<p class="libelle">Valeur totale (' + devise + ')</p>' +
        '<p class="montant">' + SUIVI.formaterMontant(t.valeur, devise) + '</p>' +
        '<p class="libelle" style="margin-top:0.6rem">Investi</p>' +
        '<p class="montant secondaire">' + SUIVI.formaterMontant(t.investi, devise) + '</p>' +
        '<p class="libelle" style="margin-top:0.6rem">Plus / moins-value</p>' +
        '<p class="montant secondaire ' + classe + '">' + SUIVI.formaterMontant(pv, devise) +
        ' <span style="font-size:0.8rem">(' + pourcent(pvPct) + ')</span></p>' +
        '</div>';
    }).join("");
  }

  // ----- Tableau -----
  function afficherTableau() {
    var corps = $("corps-tableau");
    var vide = $("tableau-vide");
    var actifs = STOCKAGE.actifs();
    vide.hidden = actifs.length > 0;
    corps.innerHTML = actifs.map(function (a) {
      var investi = a.quantite * a.prixAchat;
      var valeur = a.quantite * a.prixCours;
      var pv = valeur - investi;
      var pvPct = investi > 0 ? (pv / investi) * 100 : 0;
      var classe = pv >= 0 ? "positif" : "negatif";
      var auto = a.auto && a.type === "crypto" ?
        '<div class="date-cours">' + dateCoursLisible(a.dateCours) + '</div>' : '';
      return '<tr>' +
        '<td><div class="nom-actif">' + echapper(a.nom) + '</div>' +
        (a.symbole ? '<div class="symbole-actif">' + echapper(a.symbole) + '</div>' : '') + auto + '</td>' +
        '<td><span class="badge ' + a.type + '">' + (STOCKAGE.LIBELLES[a.type] || a.type) + '</span></td>' +
        '<td class="nombre">' + a.quantite + '</td>' +
        '<td class="nombre">' + SUIVI.formaterMontant(a.prixAchat, a.devise) + '</td>' +
        '<td class="nombre">' + SUIVI.formaterMontant(a.prixCours, a.devise) + '</td>' +
        '<td class="nombre">' + SUIVI.formaterMontant(investi, a.devise) + '</td>' +
        '<td class="nombre">' + SUIVI.formaterMontant(valeur, a.devise) + '</td>' +
        '<td class="nombre ' + classe + '">' + SUIVI.formaterMontant(pv, a.devise) +
        '<br><span style="font-size:0.78rem">' + pourcent(pvPct) + '</span></td>' +
        '<td>' +
        '<button type="button" class="btn-lien" data-edition="' + a.id + '">Modifier</button>' +
        '<button type="button" class="btn-supprimer" data-suppression="' + a.id + '">Supprimer</button>' +
        '</td>' +
        '</tr>';
    }).join("");
  }

  function echapper(texte) {
    var div = document.createElement("div");
    div.textContent = String(texte == null ? "" : texte);
    return div.innerHTML;
  }

  // ----- Formulaire -----
  function remplirType() {
    var select = $("champ-type");
    select.innerHTML = STOCKAGE.TYPES.map(function (t) {
      return '<option value="' + t + '">' + STOCKAGE.LIBELLES[t] + '</option>';
    }).join("");
  }

  function champCryptoVisibles() {
    var crypto = $("champ-type").value === "crypto";
    $("champ-auto-bloc").hidden = !crypto;
    majChampId();
  }

  function majChampId() {
    var crypto = $("champ-type").value === "crypto";
    var auto = $("champ-auto").checked;
    $("champ-id-bloc").hidden = !(crypto && auto);
  }

  function viderFormulaire() {
    etat.editionId = null;
    $("titre-formulaire").textContent = "Ajouter un actif";
    $("btn-envoyer").textContent = "Ajouter";
    $("btn-annuler").hidden = true;
    $("form-actif").reset();
    $("champ-devise").value = "EUR";
    champCryptoVisibles();
    $("erreur-formulaire").textContent = "";
  }

  function remplirFormulaire(actif) {
    etat.editionId = actif.id;
    $("titre-formulaire").textContent = "Modifier un actif";
    $("btn-envoyer").textContent = "Enregistrer";
    $("btn-annuler").hidden = false;
    $("champ-nom").value = actif.nom;
    $("champ-symbole").value = actif.symbole;
    $("champ-type").value = actif.type;
    $("champ-quantite").value = actif.quantite;
    $("champ-prixAchat").value = actif.prixAchat;
    $("champ-prixCours").value = actif.prixCours;
    $("champ-devise").value = actif.devise;
    $("champ-auto").checked = Boolean(actif.auto);
    $("champ-id").value = actif.coingeckoId;
    champCryptoVisibles();
    $("erreur-formulaire").textContent = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function envoyer(e) {
    e.preventDefault();
    var nom = $("champ-nom").value.trim();
    if (!nom) {
      $("erreur-formulaire").textContent = "Le nom de l'actif est obligatoire.";
      return;
    }
    var donnees = {
      nom: nom,
      symbole: $("champ-symbole").value,
      type: $("champ-type").value,
      quantite: $("champ-quantite").value,
      prixAchat: $("champ-prixAchat").value,
      prixCours: $("champ-prixCours").value,
      devise: $("champ-devise").value,
      auto: $("champ-auto").checked,
      coingeckoId: $("champ-id").value
    };
    if (etat.editionId) {
      STOCKAGE.modifierActif(etat.editionId, donnees);
    } else {
      STOCKAGE.ajouterActif(donnees);
    }
    viderFormulaire();
  }

  // ----- Bouton ⟳ Cours (remonté dans la barre de navigation) -----
  function brancherBoutonCours() {
    var btn = $("btn-cours");
    btn.addEventListener("click", function () {
      btn.disabled = true;
      btn.textContent = "⟳ Mise à jour…";
      SUIVI.rafraichirCours().then(function (resultat) {
        STOCKAGE.enregistrerInstantaneDuJour();
        btn.textContent = "⟳ Rafraîchir les cours";
        btn.disabled = false;
        var note = $("note-cours");
        var textes = [];
        if (resultat.misesAJour.length > 0) {
          textes.push(resultat.misesAJour.map(function (m) {
            return m.nom + " : " + SUIVI.formaterMontant(m.prix, "EUR");
          }).join(" · "));
        }
        if (resultat.echecs.length > 0) {
          textes.push("Échec : " + resultat.echecs.map(function (e) {
            return e.nom + " (" + e.erreur + ")";
          }).join(" · "));
        }
        if (textes.length === 0) textes.push("Aucun actif crypto automatique à mettre à jour.");
        note.textContent = textes.join(" — ");
      });
    });
  }

  // ----- Initialisation -----
  document.addEventListener("DOMContentLoaded", function () {
    remplirType();
    viderFormulaire();

    $("form-actif").addEventListener("submit", envoyer);
    $("btn-annuler").addEventListener("click", viderFormulaire);
    $("champ-type").addEventListener("change", champCryptoVisibles);
    $("champ-auto").addEventListener("change", majChampId);

    $("corps-tableau").addEventListener("click", function (e) {
      var edition = e.target.getAttribute && e.target.getAttribute("data-edition");
      var suppression = e.target.getAttribute && e.target.getAttribute("data-suppression");
      if (edition) {
        var actif = STOCKAGE.actifs().filter(function (a) { return a.id === edition; })[0];
        if (actif) remplirFormulaire(actif);
      } else if (suppression) {
        var cible = STOCKAGE.actifs().filter(function (a) { return a.id === suppression; })[0];
        if (cible && window.confirm("Supprimer « " + cible.nom + " » du portefeuille ?")) {
          if (etat.editionId === cible.id) viderFormulaire();
          STOCKAGE.supprimerActif(cible.id);
        }
      }
    });

    brancherBoutonCours();

    // Premier affichage, puis réaffichage à chaque changement de données
    afficherTotaux();
    afficherTableau();
    window.addEventListener("suivi:maj", function () {
      afficherTotaux();
      afficherTableau();
    });
  });
})();
