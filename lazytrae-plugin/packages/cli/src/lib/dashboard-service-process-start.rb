# Read an individual macOS process start time using the public libproc API.
require 'fiddle/import'

module ProcessInspection
  extend Fiddle::Importer
  dlload '/usr/lib/libproc.dylib'
  extern 'int proc_pidinfo(int, int, unsigned long long, void*, int)'

  PROC_PIDTBSDINFO = 3
  # Layout from macOS sys/proc_info.h.
  ProcessInfo = struct [
    'unsigned int status_fields[3]',
    'unsigned int pid',
    'unsigned int owner_and_parent[8]',
    'char command[16]',
    'char name[32]',
    'unsigned int process_details[6]',
    'unsigned long long start_seconds',
    'unsigned long long start_microseconds'
  ]
end

exit 65 unless ARGV.length == 1
pid = Integer(ARGV.first, 10, exception: false)
exit 65 unless pid && pid.between?(2, 2**31 - 1)

info = ProcessInspection::ProcessInfo.malloc
size = ProcessInspection::ProcessInfo.size
count = ProcessInspection.proc_pidinfo(pid, ProcessInspection::PROC_PIDTBSDINFO, 0, info, size)
exit 0 if count <= 0 && Fiddle.last_error == Errno::ESRCH::Errno
exit 65 unless count == size && info.pid == pid && info.start_seconds > 0

puts Time.at(info.start_seconds).asctime
