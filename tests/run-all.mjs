// 顺序载入全部单元测试（避免某些受限环境里 node --test 子进程被禁止）。
import './calendar.test.mjs';
import './random.test.mjs';
import './liuyao.test.mjs';
import './casting.test.mjs';
import './interpretation.test.mjs';
