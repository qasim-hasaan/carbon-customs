-- Hot hatches and pickup trucks get their own showroom sections.
alter table vehicles drop constraint vehicles_segment_check;
alter table vehicles add constraint vehicles_segment_check check (segment in ('sports', 'hatchback', 'sedan', 'suv', 'truck', 'motorcycle'));
