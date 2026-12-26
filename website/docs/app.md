---
title: "User guide"
description: "First use, playback, classroom controls and Linux graphics."
section: guide
---

<script setup>
import table from '@shots/table.png'
import gallery from '@shots/gallery.png'
import drop from '@shots/free-fall.png'
import swing from '@shots/simple-pendulum.png'
</script>

## Open an experiment

Choose your language on first launch. **Table** lists the graphs. **Gallery** offers larger pictures. Choose a row or a card to start paused. The app remembers your language and view when local storage is available.

<img :src="table" alt="Table showing both experiments and their graphs">

<details>

<summary>Gallery view</summary>

<img :src="gallery" alt="Gallery cards for the ball and pendulum">

</details>

Use **Board mode** for larger controls. Change language or theme from the top bar. **Back to main menu** ends the run. Opening the experiment again restores its defaults.

## Pause, measure, repeat

Press **Play** or step by 0.1 s. The timeline pauses at the selected time. **Reset** keeps your settings. Changing a physical input returns the clock to zero. Read the simulation time even at faster playback.

**Free fall.** Try 40 m on Earth and select **Halfway**. The height is 30 m. Both graph cursors mark the same time. Change location to repeat on the Moon or Mars.

<img :src="drop" alt="30 m at half of the fall time">

**Simple pendulum.** Try 1 m and +30° on Earth. **First crossing** takes you to the bottom at 0.510 s. The arrow shows tangential velocity. The graph shows signed angular velocity. Release at 0° to see equilibrium, then restore the previous angle.

<img :src="swing" alt="First crossing with negative angular velocity">

Open the book to pause and predict. Return to the experiment, run the trial and reopen the same activity to reveal the explanation. Closing the guide leaves playback paused. Resume with **Play**.

## Offline and Linux

The installed desktop computes locally and works offline. This website uses interpolated samples. Linux DEB and RPM packages are local previews. Updates are manual. Check the [technical guide](./technical.md) before building.

If the Linux window stays black, close the app and use the launcher’s compatibility action if available, or run the installed application with the following command.

`/usr/bin/openfizika --compatibility`

**Just this once** or Escape leaves the next start unchanged. **Always use it** remembers the choice, which may reduce graphics performance. To undo, run the command again, choose **Restore system defaults** and restart normally. Inherited WebKit rendering overrides suppress this prompt.
