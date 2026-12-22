-- Gallery management: the owner must be able to read objects in the
-- public "designs" bucket through the API (storage remove/update look the
-- object up first). Public image URLs keep working without this.
create policy designs_obj_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'designs' and private.owns_business(private.try_uuid((storage.foldername(name))[1])));
