import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";

export default [
  { ignores: ["node_modules/", "prisma/migrations/"] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2023, sourceType: "module", globals: globals.node },
    rules: {
      // "_" marca parâmetro obrigatório não usado (ex.: o next do errorHandler);
      // ignoreRestSiblings permite tirar um campo com { senha, ...resto }.
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", ignoreRestSiblings: true }],
    },
  },
  {
    // Controllers e services acessam o banco só por lib/prismaLoja.js,
    // para nenhuma consulta de loja ficar sem o filtro de lojaId.
    files: ["src/controllers/**", "src/services/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/lib/prisma.js"],
              message:
                "Use prismaDaLoja(lojaId) de lib/prismaLoja.js. Para acesso global (só SUPERADMIN/login), use prismaDeTodasAsLojas.",
            },
          ],
        },
      ],
    },
  },
  // Por último: desliga as regras de formatação, que ficam com o Prettier.
  prettier,
];
