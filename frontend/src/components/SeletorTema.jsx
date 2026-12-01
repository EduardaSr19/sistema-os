import { Monitor, Moon, Sun } from "lucide-react";
import { useTema } from "../lib/tema.js";

const OPCOES = [
  { tema: "claro", rotulo: "Claro", icone: Sun },
  { tema: "escuro", rotulo: "Escuro", icone: Moon },
  { tema: "sistema", rotulo: "Sistema", icone: Monitor },
];

// Fica no menu lateral, que é escuro nos dois temas (por isso as cores "tinta").
export function SeletorTema() {
  const { tema, setTema } = useTema();

  return (
    <div role="radiogroup" aria-label="Tema" className="flex rounded-lg bg-tinta-950 p-1">
      {OPCOES.map(({ tema: opcao, rotulo, icone: Icone }) => (
        <button
          key={opcao}
          type="button"
          role="radio"
          aria-checked={tema === opcao}
          title={rotulo}
          onClick={() => setTema(opcao)}
          className={`flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-xs transition ${
            tema === opcao ? "bg-tinta-800 text-white" : "text-tinta-400 hover:text-white"
          }`}
        >
          <Icone className="h-3.5 w-3.5" aria-hidden="true" />
          {rotulo}
        </button>
      ))}
    </div>
  );
}
