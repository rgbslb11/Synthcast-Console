begin;
update gamecast_qfg.release_control set writes_enabled = false, updated_at = now() where singleton;
update gamecast_qfg.scheduler_cron_control set enabled = false, updated_at = now() where singleton;
select cron.alter_job(jobid, active := false) from cron.job where jobname = 'gamecast_qfg';
commit;
