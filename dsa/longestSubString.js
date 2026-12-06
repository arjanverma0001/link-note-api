function lengthOfLongestSubstring(s){ // abcabcbb
    const lastSeen = new Map();

    let left = 0;
    let maxLen = 0;

    for(let right = 0; right < s.length; right++){ // right 3
        const char = s[right];// a, b, c, a
        if(lastSeen.has(char) && lastSeen.get(char) >= left){
            left = lastSeen.get(char) + 1; // left 1
        }
        lastSeen.set(char, right); // [a, 0] [b, 1] [c, 2] [a, 3]
        maxLen = Math.max(maxLen, right - left + 1);// [0, 0 - 0 + 1 => 1], [1, 1 - 0 + 1 => 2] [2, 2 - 0 + 1 => 3], [3, 3 - 1 + 1 => 3]
    }
    return maxLen;
}

console.log(lengthOfLongestSubstring("abcabcbb")); // 3 ("abc")
console.log(lengthOfLongestSubstring("bbbbb"));    // 1 ("b")