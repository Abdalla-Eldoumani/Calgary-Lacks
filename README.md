# Calgary-Lacks

Fourteen volume sliders that don't want you to change the volume.

<img src="git-workflow.png" width="435" alt="The Git Workflow card. A small terminal shows lint, test, build and a volume regression test passing, then a merge and a deploy, and the last line says Deployed. Volume is now 30%.">

[Try them here](https://calgary-lacks.vercel.app). It plays sound.

The one in the picture is The Git Workflow. You type a commit message with the volume in it, and a pull request goes up. A reviewer asks for something like "Nit: can you use a constant instead of a magic number for the volume?" You push again and wait for CI, which fails 40% of the time. When it passes, your change gets merged and deployed. Then, 40% of the time, your session expires and the volume stays where it was.

The Patience goes up a tenth of a percent a second. And about 15% of the time, the number on a card is wrong on purpose.

## Running it

You need Node.

```
npm install
npm run dev
```

Each slider is one file in `src/components/sliders`, and the sound is a plain tone made in the browser. The Scream asks for your microphone, and it only measures how loud you are.

Five of them don't work on a phone. The Maze, The Physics Knob and The Patience need a mouse, and The Typing Test and The Rhythm Game need a keyboard.
