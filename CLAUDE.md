# Instruções para o Claude neste repositório

Site estático "Ruínas de Adamar" (HTML, CSS e JS puro, sem build). Visão geral, estrutura e comandos: `README.md`. Regras do sistema próprio: `docs/jogo/adamar-rpg.md`.

## Regra principal: toda mudança é integrada no site inteiro

Qualquer ajuste ou recurso novo, por menor que seja, não termina no lugar onde foi pedido. Antes de dar por pronto:

1. Procurar todos os outros lugares do processo que fazem a mesma coisa ou mostram a mesma informação e deixar igual. Os lugares que costumam repetir as coisas:
   - criador (`mesa/criador.html`, `js/criador.js`): todas as etapas, a coluna da ficha, o rodapé, a revisão, o celular (aba Ficha/Montar) e o computador;
   - cofre (`mesa/personagens.html`, `js/personagens.js`): grade, painel, ficha completa, modo Jogando;
   - área do mestre e NPCs (`mesa/mestre.html`, `mesa/npcs.html`);
   - listas de consulta (`mesa/*-gurps.html`), regras rápidas (`mesa/combate.html`), "Quero jogar" (`jogar.html`);
   - texto da ficha para o WhatsApp, a carta em imagem e a ficha impressa (`textoFicha` em `js/criador-ficha.js`, `js/carta.js`, `js/ficha-impressa.js`);
   - funcionamento sem internet (`sw.js`): página ou arquivo novo precisa abrir offline.
2. Ver os recursos que já existem antes de criar outro (recado no rodapé, caixa de problemas no topo das etapas, janelas `dialog`, seções de regras que abrem e fecham com `details.regra`, brasão gerado, ícones) e reaproveitar.
3. Atualizar a documentação que fala do assunto (`README.md`, `docs/jogo/adamar-rpg.md`).
4. Dizer no PR o que foi revisado e o que ficou de fora de propósito.

## Antes de publicar

```
node tools/gerar-dados.mjs --check
node tools/versionar.mjs          # sempre que mexer em CSS ou JS; depois --check
node tools/check-site.mjs
node --test tools/*.test.mjs
```

`versionar.mjs` muda o `?v=` em todas as páginas quando um CSS ou JS muda: todas as páginas alteradas entram no commit, não só as da pasta mexida.

Testar no celular (Playwright, `devices['Pixel 7']`) e no computador. O público principal abre o cofre no celular.

## Texto

- Português do Brasil.
- Na interface e na documentação: sem travessão e sem "você"; instruções no infinitivo ("tirar algo", "escolher o nível").
- Siglas do Adamar RPG na tela (FOR, DES, INT, VIT, PF...), nunca as do GURPS.
