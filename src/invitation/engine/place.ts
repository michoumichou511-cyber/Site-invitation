import type { Lang } from "./config";
import type { InvitationViewModel } from "./types";

type Event = InvitationViewModel["events"][number];

/** Nom et adresse de la salle dans la langue lue, si la famille les a donnés dans les deux. */
export function placeOf(vm: InvitationViewModel, event: Event, lang: Lang) {
  const place = vm.config.details?.places?.find((p) => p.venue === event.venueName?.trim());
  return {
    name: place?.name[lang] || event.venueName,
    address: place?.address?.[lang] || event.address,
  };
}
