// Script único: cifra as senhas de aparelho gravadas antes da criptografia
// e apaga as das OS já entregues. Pode rodar mais de uma vez sem problema.
// Uso: npm run cifrar-senhas
import "dotenv/config";
import { prisma } from "../src/lib/prisma.js";
import { cifrar, estaCifrado } from "../src/lib/cripto.js";

async function main() {
  const ordens = await prisma.ordemServico.findMany({
    where: { senhaAparelho: { not: null } },
    select: { id: true, status: true, senhaAparelho: true },
  });

  let cifradas = 0;
  let apagadas = 0;
  for (const ordem of ordens) {
    if (ordem.status === "ENTREGUE" || ordem.senhaAparelho === "") {
      await prisma.ordemServico.update({ where: { id: ordem.id }, data: { senhaAparelho: null } });
      apagadas++;
    } else if (!estaCifrado(ordem.senhaAparelho)) {
      await prisma.ordemServico.update({
        where: { id: ordem.id },
        data: { senhaAparelho: cifrar(ordem.senhaAparelho) },
      });
      cifradas++;
    }
  }

  console.log(`✅  ${cifradas} senha(s) cifrada(s), ${apagadas} apagada(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
