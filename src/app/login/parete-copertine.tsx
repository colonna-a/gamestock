import Image from "next/image";

const colonne = [
  ["super-mauro-bros", "elden-ringhiera", "tetrist", "cod-of-war", "pochimon", "fiffa-26"],
  ["ciabattapunk-2077", "animal-croissant", "sonnic", "la-leggenda-di-zelma", "residence-evil", "gran-turista-7"],
  ["minecrafritto", "the-last-of-bus", "call-of-divano", "red-dad-redemption", "alo-infinite", "duomo-eterno"],
  ["dark-sola", "gran-furto-motorino", "final-fantasma-vii", "assassins-crick", "the-uiccer-3", "metal-gel-solid"],
];

// Solo decorativa: nascosta ai lettori di schermo.
export function PareteCopertine() {
  return (
    <div
      aria-hidden="true"
      className="relative h-44 overflow-hidden sm:h-60 lg:h-auto"
    >
      <div className="absolute top-1/2 left-1/2 grid w-[150%] -translate-1/2 -rotate-8 grid-cols-4 gap-3 lg:gap-5">
        {colonne.map((copertine, i) => (
          <div
            key={i}
            className={`colonna-copertine flex flex-col gap-3 lg:gap-5 ${i % 2 ? "mt-[25%]" : "-mt-[25%]"}`}
          >
            {copertine.map((nome) => (
              <Image
                key={nome}
                src={`/copertine/${nome}.svg`}
                alt=""
                width={600}
                height={800}
                loading="eager"
                className="h-auto w-full rounded-md lg:rounded-lg"
              />
            ))}
          </div>
        ))}
      </div>
      {/* Sfuma la parete nello sfondo, dal lato del modulo. */}
      <div className="absolute inset-0 bg-linear-to-t from-background to-transparent to-50% lg:bg-linear-to-l lg:to-30%" />
    </div>
  );
}
