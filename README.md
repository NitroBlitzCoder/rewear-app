# Rewear

Rewear is a digital wardrobe. Add one article of clothing per photo, review its editable tags, and build outfits from the photos you have saved. Start with the sample wardrobe to try the outfit studio immediately. Use the sun and moon controls to switch between cream-and-olive light mode and plum-and-lilac dark mode. The app remembers the choice on this browser.

## Run locally

1. Download or clone this repository.
2. From the project folder, run:

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
   ```

   On Windows, use `py -m http.server 8000 --bind 127.0.0.1 --directory dist`.

3. Open [http://localhost:8000](http://localhost:8000). Use the same browser, host, and port to reopen your local wardrobe.

There is no build step. Use a current desktop or mobile browser. The localhost server serves static files. Manual tagging and the outfit engine work offline while this server is running. The optional recognition model needs internet access on first use. It downloads roughly 154 MB of model weights plus the runtime on first use and runs photo analysis in the browser. A slower connection can take several minutes. Use a plain background and one visible piece per image. If the model is unavailable, fill in the tags manually.

## GitHub Pages

1. Put these files at the root of a public GitHub repository. Use `main` as the default branch or change the branch in `.github/workflows/pages.yml`.
2. Open **Settings → Pages → Build and deployment** and select **GitHub Actions**.
3. Run **Deploy Rewear to GitHub Pages** from the Actions tab or push to `main`. The workflow publishes only `dist/`. Enable **Enforce HTTPS** in Pages settings.

Relative asset paths support project URLs such as `https://YOURNAME.github.io/rewear/`. GitHub Pages is suitable for a public project demo. Review [GitHub Pages usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) before using it to run a commercial service.

## Optional Google sign-in and cloud sync

Local mode works with the default configuration. Use your own Firebase project to enable cloud mode.

1. In your existing Firebase project, register a **Web app** via the **</>** button. Save the Web app configuration. Under **Authentication → Sign-in method**, enable **Google** and select a support email.
2. Under **Authentication → Settings → Authorized domains**, allow the hostname where the app will run. Add `YOURNAME.github.io` for GitHub Pages, or confirm the Firebase Hosting hostname is already listed. For local sign-in testing, add `localhost` and open `http://localhost:8000`. Keep the Firebase-managed `*.firebaseapp.com` auth domain from your Web app configuration.
3. Create the **Firestore Standard Edition** database named `(default)` in **production mode**. From the project folder, use the Firebase CLI to deploy the included rules and index exemption. Replace `YOUR_PROJECT_ID` with the exact **Project ID** in Firebase settings.

   ```sh
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID
   ```

   You can also publish `firestore.rules` in the Firebase console and manually exempt the `items.image` field from single-field indexing.
4. In `dist/firebase-config.mjs`, replace `null` with the Web app configuration object from Firebase. Leave `export const firebaseConfig =` in place. This config identifies the project. Keep service-account credentials and private keys outside this repository.
5. Run locally or deploy to either hosting option. In ReWear, open **Style profile → Continue with Google**. Add a test garment and sign in from a second browser with the same account to verify sync. Use a second Google account to verify a separate wardrobe. Before sharing the app publicly, use the [Rules emulator](https://firebase.google.com/docs/firestore/security/test-rules-emulator) to verify that signed-out users and the second account are denied access to the first account’s records.

The cloud wardrobe syncs its photos, edited tags, saved outfits, and style profile. Local and cloud wardrobes are separate. Each starts empty and can switch to the included sample wardrobe. A sign-out clears the cloud view from the tab and reopens the device wardrobe. Photos are re-encoded as capped JPEGs before saving, removing original image metadata and keeping each garment below Firestore’s document size limit. The Spark plan has storage, bandwidth, and daily-operation quotas shared across all users. [Firebase pricing](https://firebase.google.com/pricing) · [Firestore quotas](https://firebase.google.com/docs/firestore/quotas)

## Firebase Hosting

The included `firebase.json` serves `dist/` as a static site. Once the Web app configuration and Firestore setup are in place, deploy from the project folder:

```sh
firebase deploy --only hosting --project YOUR_PROJECT_ID
```

Open the Hosting URL printed by the CLI. The source can still live in GitHub. If Firebase Hosting serves your site, you can leave GitHub Pages disabled.

## How outfits are chosen

- The engine uses either a top and bottom or a one-piece, plus shoes. It can add a layer or an accessory. Pin a garment to build around it.
- Hot-weather filters favor lightweight pieces. Cold-weather outfits need a layer and exclude shorts, tanks, and sandals. Warmth is based on editable tags and the wearer’s preference.
- Wind and rain are separate from temperature. Wind needs an outer layer marked wind-resistant. Rain needs a water-resistant outer layer and shoes. Combined conditions need both protections on the outer layer. Use the garment editor to set **Weather protection**. Photo recognition leaves this field for you to confirm.
- The dress code controls eligibility. Time of day changes ranking and keeps daylight and evening events independently filterable from dressiness.
- Neutrals, related hues, a single accent, and deliberate contrast are supported. Multiple competing prints rank lower by default.
- Styling preference, fit, palette, and temperature comfort affect the ranking. Gender, skin tone, and build are optional notes. Each garment has independent styling and fit tags. Outfit advice describes the combination and offers an occasional wearing tip.
- Photo recognition uses a pretrained zero-shot model for type, color, and visible pattern. Warmth and dressiness use editable defaults. Representative photos and real user corrections would be needed to measure accuracy and decide whether to fine-tune.

References used for the app’s taxonomy and initial rules include [Fashionpedia](https://arxiv.org/abs/2004.12276), [DeepFashion2](https://arxiv.org/abs/1901.07973), [Learning Type-Aware Embeddings for Fashion Compatibility](https://www.ecva.net/papers/eccv_2018/papers_ECCV/html/Mariya_Vasileva_Learning_Type-Aware_Embeddings_ECCV_2018_paper.php), [Emily Post’s attire guide](https://emilypost.com/advice/attire-guide-dress-codes-from-casual-to-white-tie), [REI’s layering guide](https://www.rei.com/learn/expert-advice/layering-basics.html), and [Adobe’s color harmony guide](https://www.adobe.com/uk/creativecloud/design/discover/color-wheel.html). The bundled editorial and sample garment photography is generated.

## Security and privacy

Firestore defaults to denying access. The included rules restrict records to the signed-in owner and validate field names, types, and size. Cloud photos go to your Firestore project only when explicitly saved to a signed-in wardrobe. Local photos and preferences live in this browser’s IndexedDB. Firebase sign-in lasts for the browser tab session. There is no analytics integration. The app uses a browser Content Security Policy and limits uploads to supported raster images. Internet requests go to the font, optional model, and optional Firebase providers.

GitHub Pages project URLs under the same account share an origin. Run only trusted applications on that origin, or use a dedicated hostname for stronger browser storage isolation. CrowdStrike’s endpoint product has a time-limited trial and a separate role from Firebase authorization. [CrowdStrike pricing](https://www.crowdstrike.com/en-us/pricing/)

## Interface component

Garment cards use Simon Goellner’s [Hover Tilt](https://github.com/simeydotme/hover-tilt) web component for pointer tilt. The scroll choreography and card artwork are ReWear’s own.
