# AuraClipBase

See your aura. Touch and hold the sky, light gathers under your finger, and the northern lights burst into your colors, with a name and a line about you. Then paint the sky with a finger, read a friend's, find all twelve, and save yours as a high-quality wallpaper for your lock screen. Made for pages that open in Aura Browser and its App Clip.

![The sky, holding a finger on it, an aura, painting, and the collection](preview.jpg)

One file, about 33 KB compressed. No libraries, nothing sent anywhere.

## Add it

Put this line first inside `<body>`:

```html
<script src="https://cdn.jsdelivr.net/gh/tdemers218/AuraClipBase@1/auraclip-base.js"></script>
```

Or copy `auraclip-base.js` into your project and point to it there. Your page then keeps working offline, and nothing depends on another site.

## Use it

```js
AuraClipBase.stay();    // show the sky, and open to it from now on on this phone
AuraClipBase.show();    // show it this time only
AuraClipBase.hide();    // take it away
AuraClipBase.forget();  // stop opening to it, drop its auras: your page is back
```

Or with no JavaScript:

```html
<button data-auraclip="stay">Done</button>
```

After `stay()`, the sky is on screen before the rest of your page when it opens again. That's why the line goes first.

**Back to your page by hand:** hold two fingers still in the top third of the screen for two seconds.

## Options

For `stay({ … })` and `show({ … })`. The first three also work on the script tag, for example `data-aura="prism"`.

| Option | What it does |
| --- | --- |
| `aura` | The one the first reading gives. Left to chance if left out |
| `sound` | `false`: silent |
| `back` | `false`: turns off the two-finger way back |
| `onBack` | A function called after the two-finger way back |

The auras: `borealis`, `current`, `evergreen`, `rose`, `afterglow`, `violet`, `storm`, `wild`, `wind`, `glacier`, `eclipse`, `prism`. The same list is in `AuraClipBase.auras`.

`AuraClipBase.active` is `true` while the sky is up. The page also gets an `auraclip` event:

```js
document.addEventListener("auraclip", (e) => {
  if (e.detail.active) pauseMyPage(); else resumeMyPage();
});
```

## Good to know

- While the sky is up, touches, clicks and keys don't reach your page. Timers, sounds, Bluetooth and Aura's own events (volume buttons, for example) keep going, so stop those in the event above.
- In Aura it uses soft haptics, and the proximity sensor turns the screen off when the phone is face down. In any other browser it works without them.
- The words are in English or French, following the phone.
- It draws less finely by itself on a phone that can't keep up.
- Sound only plays when the sky is touched, and people can turn it off.
- What's kept lives in `localStorage`, under `auraclip`, `auraclip.stay` and `auraclip.quiet`.

## Try it

Open `index.html`.

## License

MIT. The Michroma font inside is by Vernon Adams, under the SIL Open Font License (see `FONT-LICENSE.txt`).
