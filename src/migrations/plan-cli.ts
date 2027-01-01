// 只输出变更计划，不接受写入路径。由外层备份事务核验输入、提交和恢复。
import { prepare } from "./prepare";
import { scan } from "./scan";
const root = process.argv[2];
if (!root || process.argv.length !== 3) throw Error("需要一个快照目录");
process.stdout.write(
  JSON.stringify(prepare(scan(root, "02 Lexicon"), scan(root, "01 Reading"))),
);
