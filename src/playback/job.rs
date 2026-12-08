//! A Windows job that takes its processes down when the app dies, however it dies.

use anyhow::{Context, Result, ensure};
use tokio::process::Child;
use windows_sys::Win32::Foundation::{CloseHandle, HANDLE};
use windows_sys::Win32::System::JobObjects::{
    AssignProcessToJobObject, CreateJobObjectW, JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION, JobObjectExtendedLimitInformation,
    SetInformationJobObject,
};

pub struct Job(HANDLE);

// The handle is only held and closed, which any thread may do.
unsafe impl Send for Job {}

impl Job {
    pub fn holding(child: &Child) -> Result<Self> {
        let process = child.raw_handle().context("the process already ended")?;
        // SAFETY: the calls get a handle we own, a live process handle and a
        // correctly sized, zero-initialised information block.
        unsafe {
            let handle = CreateJobObjectW(std::ptr::null(), std::ptr::null());
            ensure!(!handle.is_null(), "cannot create a job object");
            let job = Self(handle);
            let mut limits: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = std::mem::zeroed();
            limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
            let set = SetInformationJobObject(
                handle,
                JobObjectExtendedLimitInformation,
                (&raw const limits).cast(),
                size_of_val(&limits) as u32,
            );
            ensure!(set != 0, "cannot configure the job object");
            ensure!(
                AssignProcessToJobObject(handle, process) != 0,
                "cannot add the process to the job object"
            );
            Ok(job)
        }
    }
}

impl Drop for Job {
    fn drop(&mut self) {
        // SAFETY: the handle came from CreateJobObjectW and is closed once.
        unsafe { CloseHandle(self.0) };
    }
}
