import colors from "tailwindcss/colors";
import plugin from "tailwindcss/plugin";

// ----- Modo escuro -----
// As cores da interface viram variáveis CSS. No modo escuro (classe "dark" no <html>)
// cada escala se espelha: o fundo claro (slate-50) vira escuro, o texto escuro
// (slate-900) vira claro, e assim por diante. Assim os componentes usam as mesmas
// classes (bg-superficie, text-slate-900, bg-emerald-50...) nos dois temas, sem
// precisar de "dark:" em cada uma.

const TONS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

// Cinzas: espelho completo, com dois ajustes:
// - 100 vai para 800 (e não 900): 900 é a cor dos cards no escuro, e as caixas
//   cinza-claro (dicas, etiquetas) sumiriam dentro deles;
// - 400 e 500 trocam entre si, para o texto fraco continuar legível.
const ESPELHO_CINZA = {
  50: 950, 100: 800, 200: 800, 300: 700, 400: 500, 500: 400,
  600: 300, 700: 200, 800: 100, 900: 50, 950: 50,
};
// Cores de status e da marca: os tons claros (fundos) e escuros (textos) se espelham;
// os do meio (400 a 600, usados em botões e barras) ficam iguais.
const ESPELHO_COR = {
  50: 950, 100: 900, 200: 800, 300: 700, 400: 400, 500: 500,
  600: 600, 700: 300, 800: 200, 900: 100, 950: 50,
};

// A marca é o âmbar padrão do Tailwind (clima de bancada/diagnóstico).
const FAMILIAS = {
  slate: { cores: colors.slate, espelho: ESPELHO_CINZA },
  marca: { cores: colors.amber, espelho: ESPELHO_COR },
  amber: { cores: colors.amber, espelho: ESPELHO_COR },
  emerald: { cores: colors.emerald, espelho: ESPELHO_COR },
  rose: { cores: colors.rose, espelho: ESPELHO_COR },
  blue: { cores: colors.blue, espelho: ESPELHO_COR },
  violet: { cores: colors.violet, espelho: ESPELHO_COR },
};

// "#0f172a" -> "15 23 42" (formato que aceita opacidade: bg-slate-900/50).
function canais(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `${n >> 16} ${(n >> 8) & 255} ${n & 255}`;
}

const variavel = (nome) => `rgb(var(--${nome}) / <alpha-value>)`;

const coresDoTema = Object.fromEntries(
  Object.keys(FAMILIAS).map((familia) => [
    familia,
    Object.fromEntries(TONS.map((tom) => [tom, variavel(`${familia}-${tom}`)])),
  ])
);

const variaveisClaras = { "--superficie": canais("#ffffff") };
const variaveisEscuras = { "--superficie": canais(colors.slate[900]) };
for (const [familia, { cores, espelho }] of Object.entries(FAMILIAS)) {
  for (const tom of TONS) {
    variaveisClaras[`--${familia}-${tom}`] = canais(cores[tom]);
    variaveisEscuras[`--${familia}-${tom}`] = canais(cores[espelho[tom]]);
  }
}

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ...coresDoTema,
        // Fundo de cards, inputs e menus (branco no claro, slate-900 no escuro).
        superficie: variavel("superficie"),
        // Tons fixos para áreas que são escuras nos dois temas (menu lateral, login,
        // dicas). Não mudam com o tema.
        tinta: {
          300: colors.slate[300],
          400: colors.slate[400],
          800: colors.slate[800],
          900: colors.slate[900],
          950: colors.slate[950],
        },
      },
      // Sem <alpha-value>: o Tailwind usa este valor direto como cor padrão do ring-offset.
      ringOffsetColor: { DEFAULT: "rgb(var(--superficie))" },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["'Space Grotesk'", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": variaveisClaras,
        // color-scheme deixa barras de rolagem e o calendário dos inputs no tema certo.
        ".dark": { ...variaveisEscuras, colorScheme: "dark" },
      });
    }),
  ],
};
