<div align="center">

<a href="https://maroonillion.vercel.app"><img src="docs/img/hero.webp" width="100%" alt="A small phoenix with a lantern walks across the UChicago campus at 6 a.m., from Cobb Gate to the Point, as the sun comes up over the lake"></a>

### The daily UChicago trivia game where the obvious answer is the worst one.

Seven questions a day. 25 seconds each. Doors open at midnight on January 5, 2027.

**[Play the warm-up](https://maroonillion.vercel.app)**

</div>

<br>

## Same question, two answers

<table>
<tr>
<td width="33%"><img src="docs/img/round-ask.png" alt="The question on a phone: Name an L line. The player is typing yellow line"></td>
<td width="33%"><img src="docs/img/round-obvious.png" alt="Red Line scores 10 points"></td>
<td width="33%"><img src="docs/img/round-rare.png" alt="Yellow Line scores 100 points, and a phoenix flies across the sky"></td>
</tr>
<tr>
<td align="center">You get a question.</td>
<td align="center">Say what everyone says: <b>10</b>.</td>
<td align="center">Say what hardly anyone says: <b>100</b>.</td>
</tr>
</table>

Your points are your walk across campus. Score 0 and Ash never leaves Cobb Gate. Score 700 and you see the sunrise.

| | Points | | For "Name an L line" |
|:-:|:-:|---|---|
| 🔥 | **100** | One in a Maroonillion | Yellow |
| 🟥 | **85** | Deep Stacks | Pink, Purple |
| 🟧 | **60** | Upper Level | Brown, Orange |
| 🟨 | **30** | Elective | Green, Blue |
| ⬜ | **10** | Core Requirement | Red |
| ⬛ | **0** | Overdue | You froze |

Wrong guesses only cost you time. Afterwards you get something to send the group chat:

```
Maroonillion #1
⬜🟧🔥🟨🟥⬛🟧 345/700
At: Harper
```

## Four ways to get there

Kuvia is the main one. The others are the same game with different scenery.

<table>
<tr>
<td width="50%"><a href="https://maroonillion.vercel.app"><img src="docs/img/kuvia.webp" alt="Ash walks past snowy campus buildings as the sky gets lighter"></a><br><b>Kuvia</b><br>It is 6 a.m. in January. Walk to the Point before the sun comes up.</td>
<td width="50%"><a href="https://maroonillion.vercel.app/?v=descent"><img src="docs/img/descent.webp" alt="A book cart is lowered under the Regenstein Library, down to the first nuclear reactor"></a><br><b>Descent</b><br>Ride a book cart down from the Reg to Chicago Pile-1.</td>
</tr>
<tr>
<td><a href="https://maroonillion.vercel.app/?v=elevator"><img src="docs/img/elevator.webp" alt="Elevator doors open on a new floor each time, with a squirrel waiting next to Ash"></a><br><b>Elevator</b><br>The Reg elevator has more buttons than it should.</td>
<td><a href="https://maroonillion.vercel.app/?v=quad"><img src="docs/img/quad.webp" alt="A top-down map of campus in autumn, from Cobb Gate to the lake"></a><br><b>Overworld</b><br>Campus as an old handheld game. Do not cut across the grass.</td>
</tr>
</table>

## What happens when you guess

<img src="docs/img/guess.png" alt="You type a guess, the server checks it against the answers it keeps in the vault, and your points go to the board">

- **Typos are fine.** "regenstien" counts as the Reg. If it is not sure, it asks "Did you mean". It will never mix up the 171 and the 172.
- **Reloading does not buy time.** The clock runs on the server.
- **Everyone gets the same seven**, one from each of these: campus, academics, lore, people, Hyde Park, Chicago, and a wildcard.
- **Your house can win.** Three people from one house put it on the House Cup. The best average takes it.

## The answers

There are 199 questions and 29,953 answers, and every question lists the sources we checked it against. Think we missed one? Tap "Should have counted?" after the question and it goes on a list for us to check.

> **Spoilers:** all of the answers are in [`content/`](content). Nobody will stop you from reading them. The squirrel will know.

## Run it yourself

```
npm install
npm run dev
```

Then open [localhost:3177/preview?key=dev](http://localhost:3177/preview?key=dev). The rest is in [docs/SETUP.md](docs/SETUP.md).

Built with Next.js, one DynamoDB table, and a canvas about 270 pixels tall. All of the art is drawn in code.

<br>

<div align="center"><sub>An unofficial student project in the Krillion format. Not affiliated with the University of Chicago or Krillion.</sub></div>
