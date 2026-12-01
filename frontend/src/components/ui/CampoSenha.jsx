import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// Input de senha com o botão de mostrar/ocultar. Usa-se como um <input> comum,
// inclusive dentro de <Campo> e com o register do react-hook-form (por isso o forwardRef).
export const CampoSenha = forwardRef(function CampoSenha({ className = "", ...props }, ref) {
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        ref={ref}
        type={visivel ? "text" : "password"}
        className={`${className} pr-10`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisivel((atual) => !atual)}
        aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
        aria-pressed={visivel}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center text-slate-400 hover:text-slate-600"
      >
        <Icone className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
});
