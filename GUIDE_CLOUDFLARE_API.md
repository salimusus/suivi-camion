# 📘 Guide : FleetCare sur Cloudflare Pages avec lecture photo (API Claude)

Ce guide vous explique comment déployer FleetCare sur Cloudflare Pages avec la
fonction "📸 Prendre une photo du BL" qui utilise l'intelligence artificielle Claude.

## ⏱ Durée : 15 minutes (une seule fois)

---

## 📦 Contenu du dossier

```
fleetcare-cloudflare/
├── index.html               ← l'application
├── manifest.webmanifest     ← PWA
├── sw.js                    ← Service Worker
├── icon-192.png
├── icon-512.png
└── functions/
    └── api/
        └── lire-bl.js       ← le proxy qui appelle l'API Claude (clé cachée)
```

⚠️ **IMPORTANT** : gardez bien la structure des dossiers `functions/api/lire-bl.js`.
C'est cette structure exacte qui crée l'adresse `/api/lire-bl` que l'app appelle.

---

## 🚀 ÉTAPE 1 : Créer un compte Cloudflare (gratuit)

1. Allez sur https://dash.cloudflare.com/sign-up
2. Créez un compte gratuit (email + mot de passe)
3. Confirmez votre email

---

## 🚀 ÉTAPE 2 : Créer le projet Pages

### Méthode A — Glisser-déposer (la plus simple)

1. Dans le tableau de bord Cloudflare, menu de gauche → **Workers & Pages**
2. Cliquez sur **Create application** → onglet **Pages** → **Upload assets**
3. Donnez un nom au projet : `fleetcare`
4. **Glissez-déposez TOUT le contenu** du dossier `fleetcare-cloudflare`
   (les fichiers ET le dossier `functions`)
5. Cliquez sur **Deploy site**
6. Attendez 1 minute → votre app est en ligne à `https://fleetcare.pages.dev`

### Méthode B — Via Git (si vous préférez)

1. Poussez le dossier sur un dépôt GitHub
2. Cloudflare Pages → **Connect to Git** → sélectionnez le dépôt
3. Build settings : laissez vide (pas de build nécessaire)
4. Deploy

---

## 🔑 ÉTAPE 3 : Configurer votre clé API Claude (CRUCIAL)

C'est ici que votre clé API reste **secrète et sécurisée**.

1. Dans votre projet Cloudflare Pages, allez dans **Settings** (Paramètres)
2. Section **Variables and Secrets** (Variables d'environnement)
3. Cliquez sur **Add** (Ajouter)
4. Remplissez :
   - **Variable name** : `ANTHROPIC_API_KEY`
   - **Value** : collez votre clé API (celle qui commence par `sk-ant-...`)
   - **Type** : choisissez **Secret** (pour qu'elle soit chiffrée)
5. Cliquez sur **Save**
6. **IMPORTANT** : Cliquez sur **Retry deployment** ou redéployez pour que la clé soit prise en compte

✅ Votre clé est maintenant stockée de façon sécurisée côté serveur. Personne ne peut la voir.

---

## 📱 ÉTAPE 4 : Installer sur la tablette

1. Sur votre tablette Redmi, ouvrez Chrome
2. Allez sur `https://fleetcare.pages.dev`
3. Menu Chrome (⋮) → **Installer l'application**
4. FleetCare apparaît sur l'écran d'accueil

---

## ✅ ÉTAPE 5 : Tester la lecture photo

1. Ouvrez FleetCare
2. Stock → **+ Ajouter une pièce**
3. Cliquez sur **📸 PRENDRE UNE PHOTO DU BL**
4. Photographiez un bon de livraison
5. Attendez quelques secondes (lecture intelligente)
6. Les champs se remplissent automatiquement : référence, désignation, quantité, prix, catégorie

---

## 💰 Coût

- **Cloudflare Pages** : gratuit (largement suffisant)
- **API Claude** : payant mais très peu cher
  - ~0,003 à 0,01 $ par lecture de BL (moins d'1 centime)
  - 100 BL/mois ≈ moins de 1 $/mois
  - Surveillez votre consommation sur console.anthropic.com

---

## ⚠️ Problèmes courants

### ❌ "le service n'est pas configuré"
→ La clé API n'est pas définie. Refaites l'ÉTAPE 3 et redéployez.

### ❌ "Erreur API Claude (401)"
→ Clé API invalide ou expirée. Vérifiez-la sur console.anthropic.com.

### ❌ "Erreur API Claude (429)"
→ Vous avez dépassé votre quota ou vos crédits sont épuisés. Rechargez sur console.anthropic.com.

### ❌ La photo ne se lance pas
→ Autorisez l'accès à la caméra dans Chrome.

### ❌ Les modifications n'apparaissent pas
→ Videz le cache Chrome (Paramètres → Confidentialité → Effacer données de navigation → cache).

---

## 🔄 Pour mettre à jour l'app plus tard

Quand vous recevez une nouvelle version de `index.html` :
1. Cloudflare Pages → votre projet → **Create deployment**
2. Glissez le nouveau `index.html` (et gardez le dossier functions)
3. Deploy

OU si vous utilisez Git : poussez le nouveau fichier, le déploiement est automatique.

---

## 🛟 Solution de secours

Si la lecture photo ne marche pas (pas de connexion, quota dépassé...),
vous pouvez toujours utiliser **Google Lens + coller le texte** dans la zone
de texte en dessous du bouton photo. Cette méthode fonctionne sans l'API.

---

**Bon déploiement !** Une fois en place, la lecture photo sera rapide et précise.
