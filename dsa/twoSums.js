function twoSum(arr, target){
    const seen = new Map();
    for(let i = 0; i < arr.length; i++){
        const complement = target - arr[i]; // 9 - 2
        if(seen.has(complement)){ // 7
            return [seen.get(complement), i]; // [1, 0]
        }
        seen.set(arr[i], i); // [2, 0]
    }
    return [];
}



console.log(twoSum([2, 7, 11, 15], 9));