# ReWear

ReWear is a digital wardrobe that suggests outfits from clothes you already own. Add photos of your clothes and find combinations for the weather, the occasion, or a piece you want to wear.

**[Open ReWear](https://nitroblitzcoder.github.io/rewear-app/)** · Free to try in your browser. No account needed for the sample or local wardrobe.

## Try an outfit

1. Open **Outfit studio** and choose **Sample wardrobe** from the **Wardrobe** menu.
2. Pick a temperature, time of day, and dress code. Use **Wind & rain** for wet or windy days, or **Build around** to pick a specific garment.
3. Select **Find outfits**. Bookmark a combination to keep it under **Saved looks**.

## Build your wardrobe

1. Open **Wardrobe → Add clothing**. Upload one garment per photo in JPG, PNG, or WebP format, up to 16 MB. A plain background and good lighting help.
2. Enter your tags or choose **Suggest tags** to get a starting point for clothing type, color, and pattern. The first use downloads a model and may take a few minutes. Photo analysis runs in your browser.
3. Check the tags and select **Save clothing**. Set **Weather protection** yourself on outerwear and shoes so ReWear can use them for wind and rain.
4. In **Outfit studio**, choose **My clothes**. For a complete outfit, add shoes and either a top and bottom or a one-piece. Cold weather needs a layer. Rain needs water-resistant outerwear and shoes.

Use **Style profile** to set your preferred fit, palette, styling, and temperature comfort. These preferences help rank outfits. Gender, skin tone, and build are optional profile notes.

## Where your wardrobe is saved

- **Local wardrobe.** Your photos, tags, saved looks, and profile stay in the browser you use. Reopen the same site in the same browser profile to find them. Clearing the site's browser data can erase your local wardrobe.
- **Cloud wardrobe.** On the live site, go to **Style profile → Continue with Google** to use a separate wardrobe that syncs across devices signed in to the same Google account. Items from your local wardrobe stay where you saved them.
- **Photo privacy.** ReWear removes original photo metadata when preparing images for storage. Firebase stores photos when you save them to your signed-in wardrobe. ReWear's Firestore rules limit cloud wardrobe access to the signed-in owner.

## Run on your computer

Download or clone this repository and install Python 3 if needed. Open a terminal in the project folder and run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows, use `py` in place of `python3`. Open [http://localhost:8000](http://localhost:8000) and leave the terminal running while you use ReWear. No build step is required. The sample wardrobe, manual tagging, and outfit matching work without internet access while the server runs. Google sign-in and the initial model download require internet access.

<details>
<summary>Publish your own copy</summary>

### GitHub Pages

1. Push this repository to your GitHub account. In **Settings → Pages**, select **GitHub Actions** as the deployment source.
2. Run **Deploy Rewear to GitHub Pages** from the **Actions** tab, or push to `main` once Pages is configured. The workflow publishes `dist/`.
3. Open the site link shown in **Settings → Pages** and enable **Enforce HTTPS**.

### Firebase for your copy

You can use local wardrobes without configuring Firebase. To disable cloud sign-in in your copy, set `firebaseConfig` to `null` in `dist/firebase-config.mjs`.

1. Create or open your Firebase project and register a web app. In **Authentication → Sign-in method**, enable **Google** and choose a support email.
2. In **Authentication → Settings → Authorized domains**, add your site's hostname, such as `YOURNAME.github.io`. For local sign-in, also add `localhost`. Keep the Firebase-managed `authDomain` from your web app configuration.
3. Create the default Firestore Standard Edition database in production mode. Deploy the included rules and indexes from the project folder:

   ```sh
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID
   ```

4. In `dist/firebase-config.mjs`, replace the config object with the one from your own Firebase web app. Keep service-account credentials and private keys out of the repository.
5. Redeploy the site. Sign in, save a test garment, and confirm that it appears when you sign in with the same account in a second browser. Use another account to confirm it gets a separate wardrobe.

To serve the same files through Firebase Hosting, run `firebase deploy --only hosting --project YOUR_PROJECT_ID` and open the URL printed by the CLI.

</details>

<details>
<summary>Styling references and credits</summary>

- Garment categories and outfit compatibility draw on [Fashionpedia](https://arxiv.org/abs/2004.12276), [DeepFashion2](https://arxiv.org/abs/1901.07973), and [Learning Type-Aware Embeddings for Fashion Compatibility](https://www.ecva.net/papers/eccv_2018/papers_ECCV/html/Mariya_Vasileva_Learning_Type-Aware_Embeddings_ECCV_2018_paper.php).
- The initial outfit rules draw on [Emily Post’s dress code guide](https://emilypost.com/advice/attire-guide-dress-codes-from-casual-to-white-tie), [REI’s guide to layering](https://www.rei.com/learn/expert-advice/layering-basics.html), and [Adobe’s guide to color harmony](https://www.adobe.com/uk/creativecloud/design/discover/color-wheel.html).
- Garment cards use Simon Goellner’s [Hover Tilt](https://github.com/simeydotme/hover-tilt). The bundled editorial and sample garment images are generated.

</details>
