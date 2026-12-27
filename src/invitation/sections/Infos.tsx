import { COUPLE_EVENTS } from "@/lib/orders/details";
import type { InvitationViewModel } from "../engine/types";
import type { SectionProps } from "./types";

type Item = { kind: string; label: string; value: React.ReactNode };

/** Y a-t-il des parents à afficher ? (évite une page vide dans les mises en page à vues) */
export function hasParents({ config }: InvitationViewModel) {
  return Boolean(config.details?.parents?.first || config.details?.parents?.second);
}

/** Y a-t-il des précisions pratiques à afficher ? Repère et date limite sont dans Venue et Rsvp. */
export function hasPractical({ config }: InvitationViewModel) {
  const d = config.details;
  return Boolean(
    d &&
    (d.age || d.diploma || d.institution || d.endTime || d.audience || d.children || d.noPhotos),
  );
}

export const hasInfos = (vm: InvitationViewModel) => hasParents(vm) || hasPractical(vm);

/** Les parents : de chaque côté pour un couple, sinon un seul bloc. */
export function Parents({ vm, lang, t }: SectionProps) {
  if (!hasParents(vm)) return null;
  const { first, second } = vm.config.names;
  const parents = vm.config.details?.parents;
  const couple = COUPLE_EVENTS.includes(vm.eventType) && second;
  const sides = [
    { name: first[lang], text: parents?.first?.[lang] },
    { name: second?.[lang], text: parents?.second?.[lang] },
  ].filter((s) => s.text);

  return (
    <section className="inv-reveal inv-parents" aria-labelledby="h-parents">
      <h2 id="h-parents">{t("parents")}</h2>
      {sides.map((s, i) => (
        <p className="inv-parents-side" key={i}>
          {couple && s.name && <small>{t("parentsSide", { name: s.name })}</small>}
          <strong>{s.text}</strong>
        </p>
      ))}
    </section>
  );
}

/** Précisions pratiques : âge, diplôme, heure de fin, public, enfants, photos. */
export function Practical({ vm, lang, t }: SectionProps) {
  const d = vm.config.details;
  if (!d || !hasPractical(vm)) return null;
  const items: Item[] = [
    { kind: "age", label: t("age"), value: d.age && t("ageValue", { age: d.age }) },
    { kind: "diploma", label: t("diploma"), value: d.diploma?.[lang] },
    { kind: "institution", label: t("institution"), value: d.institution?.[lang] },
    { kind: "end", label: t("endTime"), value: d.endTime && <bdi>{d.endTime}</bdi> },
    { kind: "audience", label: t("audience"), value: d.audience && t(`audience_${d.audience}`) },
    { kind: "children", label: t("children"), value: d.children && t(`children_${d.children}`) },
    { kind: "photos", label: t("noPhotos"), value: d.noPhotos && t("noPhotosText") },
  ].filter((item) => item.value);

  return (
    <section className="inv-reveal inv-infos" aria-labelledby="h-infos">
      <h2 id="h-infos">{t("infosTitle")}</h2>
      <dl className="inv-infos-list">
        {items.map((item) => (
          <div className="inv-infos-item" data-kind={item.kind} key={item.kind}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Parents puis précisions pratiques. Rien si tout est vide. */
export function Infos(props: SectionProps) {
  return (
    <>
      <Parents {...props} />
      <Practical {...props} />
    </>
  );
}
