# Tic-tac-toe

A two-player tic-tac-toe game. It started as a Java program for the terminal, and a web version in TypeScript is being built to replace it. The game's text is in Brazilian Portuguese.

In the web version, two people can play one local match in the browser. Online matches, in a room joined by a link, are planned. See the [spec](https://github.com/fabriciolelis/tic-tac-toe/issues/15) for what it will do.

## Web version

You need Node.js 26 or later.

```sh
npm install
npm run dev
```

Open the address it prints.

These are the checks that run on every pull request:

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

The last one plays matches in a real browser. Run `npx playwright install chromium` once before it.

## Console version

You need a JDK. The commands below were tested with JDK 21. Compile from the root of the repository:

```sh
javac -d out src/*.java
```

### Local match

```sh
java -cp out Main
```

Type a name for each player, then take turns typing the number of an empty cell:

```
 X | 2 | 3
 4 | O | 6
 7 | 8 | 9
```

The first player is X. After each match the game shows the scoreboard and asks whether to play another (`S` for yes, `N` for no).

### Two terminals

Start the server in one terminal:

```sh
java -cp out Servidor
```

Then start the client in another:

```sh
java -cp out Cliente
```

Each side asks for a name. The server plays O and moves first; the client plays X. Both programs exit when the match ends.

The client always connects to `127.0.0.1` on port 1234, so both terminals must be on the same machine. To play between two machines, change `host` in `src/PartidaCliente.java` and compile again.

## Documentation

- [Glossary](GLOSSARY.md): the terms used in the code and issues of the web version.
- [Architecture decisions](docs/adr): why the web version is built the way it is.

## Contributing

Issues labelled [good first issue](https://github.com/fabriciolelis/tic-tac-toe/labels/good%20first%20issue) are a good place to start. Comment on the issue before you begin, and check that nothing listed as blocking it is still open.
