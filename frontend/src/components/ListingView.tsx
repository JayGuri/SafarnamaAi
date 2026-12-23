"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/Dialog";
import { ItineraryView } from "@/components/ItineraryView";
import { useToast } from "@/components/Toast";
import { TripMap } from "@/components/TripMap";
import { Alert, Badge, Button, ButtonLink, Card, EmptyState, ErrorState, Input, LoadingBlock } from "@/components/ui";
import { api, ApiError, errorMessage, type ListingDetail, type TripOut } from "@/lib/api";
import { dateRange, money, plural } from "@/lib/format";
import { useMe } from "@/lib/hooks";
import { isResourceId } from "@/lib/resource-id";

export function ListingView({ id, initial }: { id: string; initial?: ListingDetail }) {
  const validId = isResourceId(id);
  const listing = useQuery({
    queryKey: ["listing", id],
    queryFn: () => api<ListingDetail>(`/community/${encodeURIComponent(id)}`),
    enabled: validId,
    // The server renders the public view; the browser asks again, because members and the organiser see more.
    initialData: initial,
    initialDataUpdatedAt: 0,
  });
  const [focus, setFocus] = useState<string | null>(null);
  const [day, setDay] = useState<number | "all">("all");

  if (!validId) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <EmptyState page title="Invalid group trip link" action={<ButtonLink href="/community">Browse group trips</ButtonLink>}>
          This group trip URL isn&apos;t valid.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {listing.isPending && <LoadingBlock label="Loading group trip" />}
      {listing.isError && !listing.data &&
        (listing.error instanceof ApiError && listing.error.status === 404 ? (
          <EmptyState page title="Group trip not found" action={<ButtonLink href="/community">Browse group trips</ButtonLink>}>
            The organiser may have removed it.
          </EmptyState>
        ) : (
          <ErrorState error={listing.error} onRetry={() => listing.refetch()} title="The group trip didn't load" />
        ))}
      {listing.data && (
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-1.5 border-b border-rule pb-5">
            <Link href="/community" className="text-sm font-semibold text-ink-soft hover:text-ink">
              All group trips
            </Link>
            <h1 className="text-4xl sm:text-5xl">{listing.data.title}</h1>
            <p className="text-ink-soft">
              {listing.data.destination}
              {listing.data.country ? `, ${listing.data.country}` : ""}, {dateRange(listing.data.start_date, listing.data.end_date)}. Organised by{" "}
              {listing.data.organizer.name}.
            </p>
          </div>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-8">
              <p className="max-w-[68ch] text-lg whitespace-pre-line">{listing.data.description}</p>
              <ItineraryView
                it={listing.data.itinerary}
                focus={focus}
                onFocus={(id) => (setFocus(id), document.getElementById("listing-map")?.scrollIntoView({ block: "nearest" }))}
                onShowDay={(d) => (setDay(d), document.getElementById("listing-map")?.scrollIntoView({ block: "nearest" }))} />
            </div>
            <aside className="flex flex-col gap-6 lg:order-none">
              <div className="flex flex-col gap-6 lg:sticky lg:top-20">
                <Seats l={listing.data} />
                <div id="listing-map" className="scroll-mt-20">
                  <TripMap itinerary={listing.data.itinerary} day={day} onDayChange={setDay} focus={focus} onSelect={setFocus} className="h-[360px]" />
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}

function Seats({ l }: { l: ListingDetail }) {
  const me = useMe();
  const qc = useQueryClient();
  const router = useRouter();
  const toast = useToast();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const listingId = encodeURIComponent(l.id);
  const tripId = encodeURIComponent(l.trip_id);
  const update = (d: ListingDetail) => {
    qc.setQueryData(["listing", l.id], d);
    qc.invalidateQueries({ queryKey: ["community"] });
  };
  const join = useMutation({
    mutationFn: () => api<ListingDetail>(`/community/${listingId}/join`, { method: "POST" }),
    onSuccess: (d) => (update(d), toast("You've joined this trip")),
  });
  const leave = useMutation({
    mutationFn: () => api<ListingDetail>(`/community/${listingId}/join`, { method: "DELETE" }),
    onSuccess: (d) => (update(d), toast("You've left this trip")),
  });
  const clone = useMutation({
    mutationFn: () => api<TripOut>(`/community/${listingId}/clone`, { method: "POST" }),
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: ["trips"] });
      toast("Copied to your trips");
      router.push(`/trips/${encodeURIComponent(t.id)}`);
    },
  });
  const remove = useMutation({
    mutationFn: () => api(`/community/${listingId}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["community"] });
      qc.invalidateQueries({ queryKey: ["trip", l.trip_id] });
      toast("Listing removed");
      router.push("/community");
    },
  });
  const left = l.capacity - l.seats_taken;
  const err = join.error ?? leave.error ?? clone.error;

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="tabular font-display text-3xl">{l.price_per_person > 0 ? money(l.price_per_person, l.currency) : "Free"}</p>
          <p className="text-sm text-ink-faint">per person, paid to the organiser</p>
        </div>
        {l.status === "full" ? <Badge tone="danger">Full</Badge> : l.status === "departed" ? <Badge>Departed</Badge> : <Badge tone="success">Open</Badge>}
      </div>
      <div>
        <p className="font-semibold">
          {plural(l.seats_taken, "seat")} taken of {l.capacity}
        </p>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {Array.from({ length: l.capacity }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < l.seats_taken ? "bg-ink" : "border border-dashed border-ink/40"}`} />
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-soft">
          {l.days} days, {l.group_type} trip, {l.budget_tier} style.
        </p>
      </div>

      {err && <Alert title="That didn't work">{errorMessage(err)}</Alert>}

      {me.data === null && (
        <ButtonLink href={`/signin?next=${encodeURIComponent(`/community/${l.id}`)}`} className="w-full">
          Sign in to join or copy
        </ButtonLink>
      )}
      {me.data && !l.is_organizer && (
        <div className="flex flex-col gap-2">
          {l.joined ? (
            <>
              <p className="font-semibold text-leaf">You&apos;re on this trip.</p>
              <Contact label={`Reach ${l.organizer.name}`} value={l.contact} />
              <Button variant="secondary" loading={leave.isPending} onClick={() => leave.mutate()}>
                Leave trip
              </Button>
            </>
          ) : (
            <Button loading={join.isPending} disabled={l.status !== "open" || left <= 0} onClick={() => join.mutate()}>
              {l.status === "open" && left > 0 ? "Join this trip" : "No seats available"}
            </Button>
          )}
          <Button variant="secondary" loading={clone.isPending} onClick={() => clone.mutate()}>
            Copy plan to my trips
          </Button>
        </div>
      )}
      {me.data && l.is_organizer && (
        <div className="flex flex-col gap-3">
          <p className="font-semibold">You organise this trip.</p>
          <OrganiserTools l={l} onSaved={update} />
          <div>
            <h2 className="text-base font-semibold">Members</h2>
            {l.members?.length ? (
              <ul className="mt-1 flex flex-col divide-y divide-rule text-sm">
                {l.members.map((m) => (
                  <li key={m.id} className="py-1.5">
                    {m.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-soft">Nobody has joined yet.</p>
            )}
          </div>
          <ButtonLink variant="secondary" href={`/trips/${tripId}`}>
            Open my trip
          </ButtonLink>
          <Button variant="ghost" className="text-crimson" onClick={() => setConfirmRemove(true)}>
            Remove listing
          </Button>
          <Dialog
            open={confirmRemove}
            onClose={() => setConfirmRemove(false)}
            title="Remove this listing?"
            description="It disappears from group trips and members lose their seats. Your trip itself is kept."
          >
            {remove.isError && <Alert title="Listing not removed">{errorMessage(remove.error)}</Alert>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmRemove(false)}>
                Keep listing
              </Button>
              <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
                Remove listing
              </Button>
            </div>
          </Dialog>
        </div>
      )}
    </Card>
  );
}

/** The organiser's contact line; a web link opens, anything else is shown as written. */
function Contact({ label, value }: { label: string; value?: string | null }) {
  if (!value) return <p className="text-sm text-ink-soft">The organiser hasn&apos;t added contact details yet.</p>;
  return (
    <p className="rounded-lg bg-marigold-soft px-3 py-2">
      <span className="block text-sm font-semibold">{label}</span>
      {/^https:\/\/\S+$/.test(value) ? (
        <a href={value} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-4">
          {value}
        </a>
      ) : (
        <span className="break-words">{value}</span>
      )}
    </p>
  );
}

function OrganiserTools({ l, onSaved }: { l: ListingDetail; onSaved: (d: ListingDetail) => void }) {
  const toast = useToast();
  const [contact, setContact] = useState(l.contact ?? "");
  const save = useMutation({
    mutationFn: (body: { contact?: string; refresh?: boolean }) => api<ListingDetail>(`/community/${encodeURIComponent(l.id)}`, { method: "PATCH", body }),
    onSuccess: (d, body) => (onSaved(d), toast(body.refresh ? "Published plan updated" : "Contact details saved")),
  });
  const error = save.error instanceof ApiError ? save.error.fields.contact : undefined;
  return (
    <>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ contact: contact.trim() });
        }}
      >
        <Input label="How members reach you" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} error={error} className="flex-1" />
        <Button type="submit" variant="secondary" disabled={contact.trim().length < 3 || contact.trim() === l.contact} loading={save.isPending && !save.variables?.refresh}>
          Save
        </Button>
      </form>
      {save.isError && !error && <Alert title="Not saved">{errorMessage(save.error)}</Alert>}
      <Button variant="secondary" loading={save.isPending && !!save.variables?.refresh} onClick={() => save.mutate({ refresh: true })}>
        Publish my latest version
      </Button>
    </>
  );
}
