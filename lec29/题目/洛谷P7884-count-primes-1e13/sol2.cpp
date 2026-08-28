/**
 *    author:  zjs
 *    created: 08.08.2026 17:27:26
**/
#include <bits/stdc++.h>
#include <cassert> // <bits/stdc++.h> does not include cassert since GCC 16.
using namespace std;

#ifdef LOCAL
#include "debug.h"
#else
#define debug(...) 42
#endif

pair<vector<int>,vector<int>> get_primes(int n) {
    vector<int> lpf(n + 1);
    vector<int> primes;
    for (int i = 2; i <= n; i++) {
        if (lpf[i] == 0) {
            lpf[i] = i;
            primes.push_back(i);
        }
        for (int p : primes) {
            if (p * i > n || p > lpf[i]) break;
            lpf[p * i] = p;
        }
    }
    return {primes, lpf};
}

template <integral T>
struct fenwick {
    vector<T> a;

    fenwick(const vector<T>& a_) : a(a_) {
        for (size_t i = 0; i < a.size(); i++)
            if ((i | (i + 1))  < a.size())
                a[i | (i + 1)] += a[i];
    }

    fenwick(int n = 0, T v = 0) : fenwick(vector<T>(n, v)) {}

    // 返回前n项之和，即 a[0] + ... + a[n - 1]
    T sum(int n) {
        n = min(n, (int) a.size());
        T ans = 0;
        while (n > 0) {
            ans += a[n - 1];
            n &= n - 1;
        }
        return ans;
    }
    // 返回 a[l] + ... + a[r - 1]
    T sum(int l, int r) {
        return sum(r) - sum(l);
    }

    void push_back(T v) {
        size_t p = a.size();
        for (size_t len = 1; len & p; len <<= 1)
            v += a[p ^ len];
        a.push_back(v);
    }

    void add(int p, T v) {
        while (p < (int) a.size()) {
            a[p] += v;
            p |= p + 1;
        }
    }
    // Returns the length of the longest prefix with sum <= v
    int max_prefix(T v) {
        T sum = 0;
        size_t p = 0;
        for (size_t len = bit_floor(a.size()); len > 0; len >>= 1) {
            if (p + len <= a.size() && !(v < sum + a[p + len - 1])) {
                sum += a[p + len - 1];
                p += len;
            }
        }
        return (int) p;
    }
};

// Lucy_Hedgehog’s algorithm
long long prime_count(long long n) {
    if (n == 1) return 0;
    const int k = (int) sqrt(n);
    auto [p, lpf] = get_primes(k);
    // 对于 i = 1, 2, ..., k 还有，i 是唯一的满足 n/d == n/i 的正整数 d。我们称这些值为大值

    int t = max(pow(n, 2.0/3.0) / pow(log(n), 2.0/3.0), 1.);
    const int large = min(k, int(n / t));
    const int small = n / (large + 1);  

    fenwick<int> fw(small, 1);
    fw.add(0, -1);
    vector<bool> is_prime(small + 1, true);

    vector<long long> v(large + 1), f(large + 1);
    for (int i = 1; i <= large; i++) {
        v[i] = n / i;
        f[i] = v[i] - 1;
    }

    const int s = (int) p.size();
    for (int i = 0; i < s; i++) {
        f[1] -= (p[i] <= large ? f[p[i]] : fw.sum(n / p[i])) - i;
        if (i == s - 1) break;
        const long long L = (long long) p[i] * p[i];
        const int lim = large / p[i];
        for (int j = p[i + 1]; j <= large && v[j] >= L; j++) {
            if (lpf[j] < p[i + 1]) continue;
            if (j <= lim) { // v[j]/p[i] 是大值，等于 n/(j*p[i])。
                f[j] -= f[j * p[i]] - i;
            } else { // v[j]/p[i] 是小值
                f[j] -= fw.sum(v[j] / p[i]) - i;
            }
        }
        // 把 [2, small] 中 p 最小素因子是 p[i] 的合数筛掉
        for (long long j = (long long) p[i] * p[i]; j <= small; j += p[i])
            if (is_prime[j]) {
                is_prime[j] = false;
                fw.add(j - 1, -1);
            }
    }
    return f[1];
}

int main() {
    ios::sync_with_stdio(0);
    cin.tie(0);
    long long n;
    cin >> n;
    cout << prime_count(n) << '\n';
}