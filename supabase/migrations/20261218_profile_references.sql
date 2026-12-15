-- Keep joins and account cleanup indexed as the school roster grows.
create index if not exists poll_votes_voter_idx on public.poll_votes (voter);
create index if not exists tickets_submitter_idx on public.tickets (submitter_id);
