# Departamento de prueba

A tiny department for [ChatGPT Sites](https://learn.chatgpt.com/docs/sites), built to test one thing: can a person who doesn't code install it by pasting one line? All the data is made up.

**Para instalarlo**, abre [chatgpt.com](https://chatgpt.com) en el navegador de tu computadora y pega esta línea en un chat nuevo. Necesitas ChatGPT Plus o un plan superior.

```text
@Sites Abre https://github.com/custsees/depto-prueba y sigue INSTALAR.md para crear mi sitio privado.
```

## What it does

- Shows three example invoices, in Spanish or English, only to the site's owner.
- Gives ChatGPT two tools: read the invoices, and save a payment-reminder draft.
- Keeps approval on the page, so only the person can approve. It never sends anything.

## For developers

It needs Node.js 22.13 or newer and has no packages to install.

| Command | Result |
| --- | --- |
| `npm test` | Runs the 8 tests |
| `npm run build` | Creates `dist/` in the layout Sites publishes |

`src/index.js` is the server, `src/data.js` holds the database queries, `src/mcp.js` the agent's tools and `src/page.js` the page. Tables are in `drizzle/`.

Don't put real customer data here. This is a test, not the finished department.

## License

[MIT](LICENSE)
