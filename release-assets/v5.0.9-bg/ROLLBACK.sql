begin;
update gamecast_bg.release_control set writes_enabled = false, updated_at = now() where singleton;
update gamecast_bg.scheduler_cron_control set enabled = false, updated_at = now() where singleton;
select cron.alter_job(jobid, active := false) from cron.job where jobname = 'gamecast_bg';
commit;
