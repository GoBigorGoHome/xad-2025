---
marp: true
math: mathjax
paginate: true
theme: lecture
title: "树上 DP"
---

# 树上 DP

树上 DP 把状态定义在子树上，按树的递归结构合并儿子的信息。

---

# 内容

- 基本模型：子树合并、树上背包、换根
- 通用模板：换根 DP
- 状态设计：选或不选、连通性、距离、路径
- 计数与优化：去重、倍增、重链与数据结构
- 小结与练习

---

# 子树合并

设 $f_u$ 是子树 $u$ 的答案。先递归所有儿子，再把 $f_v$ 合并到 $f_u$。

- 求和、最值、计数都可以写成这种形式。
- 树上背包：$f_{u,j}=\max_k(f_{u,j-k}+f_{v,k})$，总复杂度 $O(n^2)$。
- 关键是先想清楚：父亲到底需要儿子的哪些信息？

---

# 换根 DP

先跑一遍 DFS，求出以 $1$ 为根时每个子树的答案；再从上往下，把父亲那边的贡献补给儿子。

合并多个儿子时，常用前缀积、后缀积或前后缀最值，避免每次重新扫所有儿子。

---

# 例题 Independent Set

[EDPC P](https://atcoder.jp/contests/dp/tasks/dp_p)

给一棵 $n$ 个点的树，每个点染黑或白，要求相邻的两个点不能同时为黑，求方案数，模 $10^9+7$。

- $n \le 10^5$

---

# 选或不选的转移

设 $f_{u,0}$ 表示 $u$ 染白时子树 $u$ 的方案数，$f_{u,1}$ 表示 $u$ 染黑时的方案数。

- $u$ 染白：儿子可以任意染，$f_{u,0}=\prod_v(f_{v,0}+f_{v,1})$。
- $u$ 染黑：儿子必须染白，$f_{u,1}=\prod_v f_{v,0}$。

答案 $f_{1,0}+f_{1,1}$，复杂度 $O(n)$。

---

# 例题 Subtree

[EDPC V](https://atcoder.jp/contests/dp/tasks/dp_v)

给一棵 $n$ 个点的树，每个点染黑或白，要求所有黑点连通。对每个 $v$，求「$v$ 必须为黑」的染色方案数，模 $M$。

- $n \le 10^5$，$M$ 不保证是质数

---

# 连通子树的换根

固定 $v$ 为黑点后，每个黑点到 $v$ 的路径都必须全黑，所以黑点集合就是一棵包含 $v$ 的连通子树，其余点全白。

先以 $1$ 为根，设 $d_u$ 为子树 $u$ 内包含 $u$ 的连通子树数：
$$
d_u=\prod_{v\in \mathrm{son}(u)}(1+d_v).
$$

设 $g_u$ 为「从 $u$ 往父亲方向延伸」的方案数（包括不延伸），$g_1=1$。对 $u$ 的儿子 $v$：
$$
g_v=1+g_u\prod_{w\in \mathrm{son}(u),\,w\ne v}(1+d_w).
$$
答案 $d_v\cdot g_v \bmod M$。用前缀积和后缀积避免除法，复杂度 $O(n)$。

---

# 换根 DP 的通用模板

把一棵子树的信息封装成 `Data`，只实现三个操作：

- `Unite(a, b)`：把两个儿子传上来的信息合并
- `AddVertex(a, v)`：把点 $v$ 自己的贡献并进去
- `MoveUp(a, v, eid)`：把 `a` 沿边 `eid` 移到顶点 `v`（`v` 是移动后的根）

`down[u]` 逆序求，`up[u]` 和 `dp[u]` 正序求；`dp[u]` 就是以 $u$ 为整棵树根时的答案。

上一页的 `Subtree` 就是 `Data {d}`、`Unite = a * b`、`AddVertex = a`、`MoveUp = a + 1`。

---

# 模板的 down 扫描

```cpp
g.dfs(0);  // 求出 order / pv / pe
for (int it = n - 1; it >= 0; --it) {
  int u = g.order[it];
  for (int eid : g.g[u]) {
    int v = g.edges[eid].from ^ g.edges[eid].to ^ u;
    if (v == g.pv[u]) continue;
    down[u] = Unite(down[u], MoveUp(down[v], u, eid));
  }
  down[u] = AddVertex(down[u], u);
}
```

---

# 模板的 up 与 dp

```cpp
for (int it = 0; it < n; ++it) {
  int u = g.order[it];
  // vals[j] = MoveUp(down[child[j]], u, eid[j])
  // suf[j]  = Unite(vals[j], suf[j + 1])
  Data pref{};
  if (g.pv[u] != -1) pref = MoveUp(up[u], u, g.pe[u]);
  for (int j = 0; j < (int) vals.size(); ++j) {
    up[child[j]] = AddVertex(Unite(pref, suf[j + 1]), u);
    pref = Unite(pref, vals[j]);
  }
  dp[u] = AddVertex(pref, u);
}
```

---

# 例题 1092F Tree with Maximum Cost

[CF 1092F](https://codeforces.com/contest/1092/problem/F)

给一棵 $n$ 个点的树，点有点权 $a_i$。选一个根 $r$，代价为 $\sum_i a_i \cdot \mathrm{dist}(i, r)$，求最大代价。

```cpp
struct Data { long long w, s; };        // w = Σa, s = Σa·dist
Unite(a, b)       = {a.w + b.w, a.s + b.s};
AddVertex(a, v)   = {a.w + a[v], a.s};
MoveUp(a, v, eid) = {a.w, a.s + a.w};   // 边权为 1
```
`dp[r].s` 就是以 $r$ 为根的代价，取最大值；复杂度 $O(n)$。

---

# 例题 219D Choosing Capital for Treeland

[CF 219D](https://codeforces.com/contest/219/problem/D)

给一棵 $n$ 个点的有向树。选一个首都 $r$，求最少反转多少条边，才能从 $r$ 到达所有点；输出最少次数和所有最优首都。

```cpp
struct Data { int bad; };               // 需要反转的边数
Unite(a, b)       = {a.bad + b.bad};
AddVertex(a, v)   = a;
MoveUp(a, v, eid) = {a.bad + (g.edges[eid].from != v ? 1 : 0)};
```
`dp[r].bad` 就是以 $r$ 为首都的答案，取最小值；复杂度 $O(n)$。

---

# 例题 1187E Tree Painting

[CF 1187E](https://codeforces.com/contest/1187/problem/E)

给一棵 $n$ 个点的树，初始全白。第一次选一个点染黑，得 $n$ 分；之后每次选一个与黑点相邻的白点染黑，得它所在的白色连通块大小。求最大得分。

```cpp
struct Data { long long sz, dep; };     // sz = 子树大小, dep = 深度和
Unite(a, b)       = {a.sz + b.sz, a.dep + b.dep};
AddVertex(a, v)   = {a.sz + 1, a.dep};
MoveUp(a, v, eid) = {a.sz, a.dep + a.sz};
```
`dp[r].dep + n` 就是以 $r$ 为根的总得分，取最大值；复杂度 $O(n)$。

---

# 例题 1881F Minimum Maximum Distance

[CF 1881F](https://codeforces.com/contest/1881/problem/F)

给一棵 $n$ 个点的树，其中 $k$ 个点是关键点。选一个点 $v$，最小化 $v$ 到最远关键点的距离，输出这个最小值。

```cpp
struct Data { int mx; };                // -INF 表示没有关键点
Unite(a, b)       = {max(a.mx, b.mx)};
AddVertex(a, v)   = {max(a.mx, key[v] ? 0 : -INF)};
MoveUp(a, v, eid) = {a.mx + 1};
```
`dp[v].mx` 就是 $v$ 到最远关键点的距离，取最小值；复杂度 $O(n)$。

---

# 模板的适用条件

- `Unite` 要满足结合律；前缀/后缀按邻接表顺序合并，若 DP 对儿子顺序敏感，要先固定顺序。
- `Data` 的默认值必须是 `Unite` 的单位元，否则叶子或根会算错。
- `MoveUp` 负责边权，`AddVertex` 负责点权，不要重复加。
- `Unite` 是 $O(1)$ 时总复杂度 $O(n)$、内存 $O(n)$；状态是数组或要做卷积时，把 `Data` 换成对应结构，复杂度另算。

---

# 例题 うなぎ

[TDPC P](https://atcoder.jp/contests/tdpc/tasks/tdpc_eel)

给一棵 $n$ 个点的树，选出 $K$ 条点不相交的路径（路径至少包含两个点），求方案数，模 $10^9+7$。

- $n \le 1000$，$K \le 50$

---

# 路径覆盖的树上背包

设 $f_{u,k,0/1/2}$ 表示子树 $u$ 内已经完成了 $k$ 条路径，且 $u$ 在当前已选路径中的度数为 $0/1/2$ 的方案数。

合并儿子 $v$ 时，枚举 $u,v$ 的度数以及是否选边 $(u,v)$：

- 不选 $(u,v)$：两边的路径互不相干，做背包合并。
- 选 $(u,v)$：两端的度数都要小于 $2$；接完之后如果这条路径闭合，就把 $k$ 加一。

只把已经闭合的路径计入 $k$，往上延伸的路径留到父亲处结算。复杂度 $O(nK^2)$。

---

# 例题 Cat in a tree

[QOJ 33](https://qoj.ac/problem/33) · [洛谷 P6574](https://www.luogu.com.cn/problem/P6574)

给定一棵 $n$ 个点的树，选出一个点集，使任意两个被选点的距离不小于 $d$，求最多能选多少个点。

- $1 \le n,d \le 2 \times 10^5$

---

# 距离约束的状态剪枝

对每个子树 $u$，只保留两个信息：

- $c_u$：子树内最多标记多少个点
- $t_u$：这些标记点中深度最小的点的深度

初始 $c_u=1$，$t_u=\mathrm{dep}_u$。

合并儿子 $v$：

- 若 $t_u+t_v-2\mathrm{dep}_u \ge d$，两边的标记点互不冲突，$c_u \leftarrow c_u+c_v$，$t_u \leftarrow \min(t_u,t_v)$。
- 否则删去较浅的那个标记点，$c_u \leftarrow c_u+c_v-1$，$t_u \leftarrow \max(t_u,t_v)$。

答案就是 $c_{\mathrm{root}}$，复杂度 $O(n)$。

---

# 距离约束的贪心正确性

子树内已经合法的标记点，往上合并时只可能和「离根最近」的那个发生冲突；更深的点距离更大，不会先冲突。

发生冲突时删较浅的、保留较深的：较浅的点在祖先看来只会更早冲突，删它不会让答案变差。

---

# 例题 括号树

[CSP-S 2019 D1T2](https://www.luogu.com.cn/problem/P5658)

给一棵以 $1$ 为根的树，每个结点上是一个 `(` 或 `)`。设根到 $u$ 的字符串中有 $k_u$ 个不同的子串是合法括号串，求 $\bigoplus_{u=1}^{n}(u \cdot k_u)$。

- $n \le 5 \times 10^5$

---

# 括号子串的 DFS 与栈

设 $f_u$ 为「以 $u$ 结尾」的合法子串数，$g_u$ 为根到 $u$ 的合法子串总数。

DFS 时维护一个栈，存当前路径上未匹配的 `(` 的位置。

- $u$ 上是 `(`：把 $u$ 入栈，$f_u=0$。
- $u$ 上是 `)` 且栈非空：弹出栈顶 $p$，$f_u=f_{\mathrm{fa}(p)}+1$。
- $u$ 上是 `)` 且栈空：$f_u=0$。

然后 $g_u=g_{\mathrm{fa}(u)}+f_u$，回溯时恢复栈。答案对每个 $u$ 算 $u \cdot g_u$ 的异或和，复杂度 $O(n)$。

---

# 例题 建造军营

[NOIP 2022 C](https://www.luogu.com.cn/problem/P8867)

给一张 $n$ 个点 $m$ 条边的无向连通图。选至少一个点建军营，并看守若干条边，使得无论 B 国切断哪一条未被看守的边，所有军营仍然两两连通。求方案数，模 $10^9+7$。

- $n \le 5 \times 10^5$，$m \le 10^6$

---

# 边双缩点与树形 DP

B 国只切断一条边，所以同一个边双内的点一定仍然连通。先用 Tarjan 求边双，缩成一棵树。

边双内部的边可以随便选，每个边双的 $w_u$ 和 $val_u$ 里会乘上 $2^{e_u}$，其中 $e_u$ 是边双内部的边数。

设 $f_{u,i,j}$：子树 $u$ 内有没有军营（$i$），子树 $u$ 外有没有军营（$j$）。

- 子树外没有军营：桥边看守与否都可以，乘 $2$。
- 子树外有军营：若子树内有军营，桥边必须看守，否则可以不看守。

按儿子合并，答案取 $f_{1,1,0}$，复杂度 $O(n)$。

---

# 例题 数据传输

[CSP-S 2022 D](https://www.luogu.com.cn/problem/P8820)

给一棵 $n$ 个点的树，点有点权。一次传输可以从一个点直接跳到树上距离不超过 $k$ 的另一个点，代价是经过的所有点的点权之和（含起点和终点）。$q$ 次询问 $s,t$，求最小代价。

- $n,q \le 2 \times 10^5$，$1 \le k \le 3$

---

# 路径跳跃的分层与倍增

把「上一个被选中的点之后已经跳过了几个点」作为状态的一层：$0 \le j < k$。继续跳过未选中的点时层数增加；选中一个点时结算并回到 $0$。

设 $dp_{x,i,y,j}$ 表示从 $x$ 的第 $i$ 层走到 $x$ 的 $2^y$ 级祖先的第 $j$ 层的最小代价（不含 $x$ 本身的贡献）。

预处理时像 LCA 一样合并两条链，查询时分别处理 $s\to \operatorname{lca}$ 和 $t\to \operatorname{lca}$，再枚举 $\operatorname{lca}$ 两侧的层合并。

复杂度 $O(k^3 n \log n)$。

---

# 拓展 树的价值

[NOIP 2025 C](https://www.luogu.com.cn/problem/P14637)

给一棵以 $1$ 为根、高度不超过 $m$ 的树，给每个点赋一个非负整数权值。设 $S_u$ 为子树 $u$ 的权值集合，树的价值为 $\sum_u \operatorname{mex}(S_u)$。求最大价值。

- 多测，$n \le 8000$，$m \le \min(n-1,800)$

---

# 黑白点与重链

三条关键观察：

1. 每个数的贡献沿着它到根的路径，所以祖先的权值不能小于后代。
2. 把点分成黑点（给自己子树的 $\operatorname{mex}$ 做贡献）和白点（把贡献让给祖先中第一个黑点）。
3. 每个黑点中 $\operatorname{mex}$ 最大的儿子一定是黑点，称为重儿子。于是每个点的贡献等于它到根的最长重链长度。

在重链上 DP：设 $dp_{u,i}$ 表示链顶 $u$ 到根的最长重链长度为 $i$ 时的最大答案；轻儿子的贡献用线段树按层维护，复杂度 $O(nm\log n)$。

---

# 小结

设计树上 DP 时，先问三个问题：

- 状态定义在子树上，还是路径上？
- 合并儿子时，父亲到底需要儿子的哪些信息？只保留这些信息。
- 计数时，每个方案是否被重复计算？跨子树的贡献在哪一步合并？

换根 DP 可以套统一模板：`Data` + `Unite`/`AddVertex`/`MoveUp`，两遍扫描加前缀/后缀。

常见模型：选/不选（Independent Set）、换根模板（Subtree、1092F、219D、1187E、1881F）、树上背包（うなぎ）；常见优化：去掉无用状态（Cat in a tree）、倍增合并（数据传输）、重链与数据结构（树的价值）。

---

# 练习

- [P1352 没有上司的舞会](https://www.luogu.com.cn/problem/P1352)
- [P2014 [CTSC1997] 选课](https://www.luogu.com.cn/problem/P2014)
- [P3047 [USACO12FEB] Nearby Cows](https://www.luogu.com.cn/problem/P3047)
- [P3174 [HAOI2009] 毛毛虫](https://www.luogu.com.cn/problem/P3174)
- [TDPC N 木](https://atcoder.jp/contests/tdpc/tasks/tdpc_tree)：加边顺序计数，树形 DP + 组合数，偏难。
- [1324F Maximum White Subtree](https://codeforces.com/contest/1324/problem/F)
- [960E Alternating Tree](https://codeforces.com/contest/960/problem/E)
- [1691F K-Set Tree](https://codeforces.com/contest/1691/problem/F)
