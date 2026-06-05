// ============================================================
// FleetCare — Worker Cloudflare Pages (fichier unique à la racine)
// Intercepte /api/lire-bl pour appeler l'API Claude (clé cachée).
// Tout le reste (index.html, etc.) est servi normalement.
// ============================================================

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Router : intercepter les routes API
    if (url.pathname === '/api/lire-bl') {
      return handleLireBL(request, env);
    }
    if (url.pathname === '/api/identifier-piece') {
      return handleIdentifierPiece(request, env);
    }

    // Tout le reste : servir les fichiers statiques (index.html, etc.)
    return env.ASSETS.fetch(request);
  }
};

// === IDENTIFICATION D'UNE PIÈCE PAR PHOTO ===
async function handleIdentifierPiece(request, env) {
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS });
  }
  if (method === 'GET') {
    return new Response(JSON.stringify({ status: 'ok', message: 'Identification pièce active', keyConfigured: !!env.ANTHROPIC_API_KEY }), { status: 200, headers: CORS });
  }
  if (method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Methode non autorisee' }), { status: 405, headers: CORS });
  }

  try {
    const body = await request.json();
    const { imageBase64, mediaType } = body;
    if (!imageBase64) {
      return new Response(JSON.stringify({ error: 'Aucune image fournie' }), { status: 400, headers: CORS });
    }
    if (!env.ANTHROPIC_API_KEY) {
      return new Response(JSON.stringify({ error: 'Cle API non configuree.' }), { status: 500, headers: CORS });
    }

    const prompt = `Tu es un expert en pieces detachees pour poids lourds (camions, semi-remorques, bennes). On te montre la photo d'une piece detachee (nue) ou de son emballage/etiquette.

Identifie la piece en lisant TOUS les marquages visibles (references gravees ou imprimees, marque, codes-barres, references constructeur) et en analysant sa forme.

Reponds UNIQUEMENT avec un objet JSON valide (sans texte avant/apres, sans backticks) :
{
  "ref": "la reference principale lue sur la piece/etiquette (ex: WK9024, P550425, 1397766) ou null si illisible",
  "refsAlternatives": ["autres references visibles", "..."],
  "brand": "marque/fabricant (ex: MANN, BOSCH, DONALDSON, MAHLE, FEBI, SACHS) ou null",
  "designation": "designation precise de la piece (ex: Filtre a gasoil, Plaquettes de frein avant)",
  "category": "UNE valeur EXACTE: FILTRE, HUILE, PNEU, FREIN, ELECTRIQUE, MOTEUR, TRANSMISSION, SUSPENSION, CARROSSERIE, HAYON, FROID, CONSOMMABLE, AUTRE",
  "compat": "vehicules/marques compatibles si visibles (ex: Volvo FH, Renault) ou null",
  "confidence": "high, medium ou low selon la lisibilite des marquages",
  "notes": "toute info utile lue (dimensions, specs) ou null"
}

Regles :
- Lis EXACTEMENT les references telles qu'imprimees, sans inventer. Si tu hesites sur un caractere, mets confidence "low".
- Si tu vois plusieurs references (constructeur + equipementier), mets la plus complete dans "ref" et les autres dans "refsAlternatives".
- Pour "category", choisis selon le type de piece identifie.
- Si la piece est illisible ou non identifiable, mets "ref": null, "confidence": "low", et decris ce que tu vois dans "designation".`;

    const apiResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType || 'image/jpeg', data: imageBase64 } },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    if (!apiResponse.ok) {
      const errText = await apiResponse.text();
      return new Response(JSON.stringify({ error: 'Erreur API Claude (' + apiResponse.status + ')', detail: errText }), { status: apiResponse.status, headers: CORS });
    }

    const data = await apiResponse.json();
    let responseText = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    responseText = responseText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

    let parsed;
    try { parsed = JSON.parse(responseText); }
    catch (e) {
      return new Response(JSON.stringify({ error: 'Reponse illisible', raw: responseText }), { status: 502, headers: CORS });
    }

    return new Response(JSON.stringify(parsed), { status: 200, headers: CORS });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Erreur serveur' }), { status: 500, headers: CORS });
  }
}

async function handleLireBL(request, env) {
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (method === 'GET') {
    return new Response(JSON.stringify({
      status: 'ok',
      message: 'Proxy FleetCare actif',
      keyConfigured: !!env.ANTHROPIC_API_KEY
    }), { status: 200, headers: CORS });
  }

  if (method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Methode non autorisee' }), {
      status: 405, headers: CORS
    });
  }

  try {
    const body = await request.json();
    const { imageBase64, mediaType } = body;

    if (!imageBase64) {
      return new Response(JSON.stringify({ error: 'Aucune image fournie' }), {
        status: 400, headers: CORS
      });
    }

    if (!env.ANTHROPIC_API_KEY) {
      return new Response(JSON.stringify({ error: 'Cle API non configuree. Verifiez ANTHROPIC_API_KEY dans les parametres Cloudflare puis redeployez.' }), {
        status: 500, headers: CORS
      });
    }

    const prompt = `Tu es un assistant specialise dans la lecture de bons de livraison et factures de pieces detachees poids lourds.

Analyse cette image de bon de livraison / facture fournisseur et extrais TOUTES les informations.

Reponds UNIQUEMENT avec un objet JSON valide (sans texte avant ou apres, sans backticks markdown) au format exact suivant :
{
  "supplier": {
    "name": "nom commercial du fournisseur (ex: MP Truck TODD) ou null",
    "siret": "numero SIRET ou SIREN ou null",
    "tva": "numero TVA intracommunautaire ou null",
    "phone": "telephone fixe ou null",
    "phone2": "telephone mobile ou null",
    "email": "adresse email ou null",
    "website": "site web ou null",
    "address": "numero et nom de rue (sans CP ni ville) ou null",
    "zip": "code postal ou null",
    "city": "ville ou null",
    "contact": "nom du contact/commercial ou null"
  },
  "blNumber": "numero de bon de livraison ou facture ou null",
  "blDate": "date au format AAAA-MM-JJ ou null",
  "totalHT": nombre ou null,
  "totalTTC": nombre ou null,
  "lines": [
    {
      "ref": "reference article principale (la plus complete, ex: GETR318566037)",
      "designation": "designation complete de la piece",
      "qty": nombre (quantite),
      "unit": "unite (PI, U, L, KG...)",
      "priceHT": nombre (prix unitaire HT) ou null,
      "category": "UNE de ces valeurs EXACTES selon le type de piece: FILTRE, HUILE, PNEU, FREIN, ELECTRIQUE, MOTEUR, TRANSMISSION, SUSPENSION, CARROSSERIE, HAYON, FROID, CONSOMMABLE, AUTRE"
    }
  ]
}

Regles importantes :
- Pour le fournisseur (supplier), prends les coordonnees de l'EMETTEUR du document (celui qui VEND/livre les pieces), PAS l'adresse de livraison du client (BEST TRANSPORT est le client, pas le fournisseur).
- N'inclus PAS dans "lines" les codes administratifs (n client, n magasin "MAG", code operateur "servi par", n TVA, SIREN, RCS).
- Une piece a une reference article ET une designation lisible (ex: "M.PIED INF.G.NOIR FH4" = marchepied).
- Extrais CHAQUE ligne de piece separement, meme s'il y en a plusieurs.
- Si la meme piece a plusieurs references (ex: GETR318566037 et 318566037), garde la plus complete comme "ref".
- Pour "category", choisis selon la designation. Ex: "M.PIED" (marchepied) = CARROSSERIE, "FILTRE" = FILTRE, "PLAQUETTE" = FREIN, "AMPOULE" = ELECTRIQUE.
- Les nombres decimaux utilisent un point (45.98), pas une virgule.
- Si une info est absente, mets null. Si aucune piece, mets "lines": [].`;

    const apiResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType || 'image/jpeg', data: imageBase64 } },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    if (!apiResponse.ok) {
      const errText = await apiResponse.text();
      return new Response(JSON.stringify({ error: 'Erreur API Claude (' + apiResponse.status + ')', detail: errText }), {
        status: apiResponse.status, headers: CORS
      });
    }

    const data = await apiResponse.json();
    let responseText = (data.content || [])
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('\n')
      .trim();

    responseText = responseText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch (e) {
      return new Response(JSON.stringify({ error: 'Reponse illisible de Claude', raw: responseText }), {
        status: 502, headers: CORS
      });
    }

    return new Response(JSON.stringify(parsed), { status: 200, headers: CORS });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Erreur serveur' }), {
      status: 500, headers: CORS
    });
  }
}
